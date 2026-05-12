'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/lib/firebase-admin';
import { getCoursesWithCurrentPrices } from '../prices/actions';
import { getCurrentPsiraReportPrice } from '../psira-prices/actions';

export type AllocatedCourse = {
    allocationId: string;
    courseId: string;
    courseName: string;
    coursePrice: number;
    allocatedAmount: number;
    isPsiraFee?: boolean;
    status?: 'cancelled';
    cancelledAt?: string;
};

export type Payment = {
  id: string;
  paymentNumber?: number;
  studentId: string;
  studentName: string;
  studentNumber?: string;
  courses?: AllocatedCourse[];
  amount: number;
  paymentDate: string;
  paymentMethod: 'Cash' | 'Card' | 'Bank Transfer' | 'Other' | 'Deposito';
  notes?: string;
  bankReference?: string;
  companyReference?: string;
  createdAt: string;
  allocated: boolean;
  allocatedAt?: string;
  paymentSlipDataUri?: string;
};

export type Refund = {
  id: string;
  studentId: string;
  studentName: string;
  studentNumber: string;
  creditBalance: number;
  refundType: 'standard' | 'full' | 'custom';
  refundTo: 'student' | 'company';
  deductionPercentage?: number;
  deductionAmount?: number;
  customAmount?: number;
  refundAmount: number;
  refundDate: string;
  refundedById: string;
  refundedByName: string;
  notes?: string;
  createdAt: string;
};

export type Payable = {
    id: string;
    studentId: string;
    studentName: string;
    studentNumber?: string;
    classId: string;
    classCode: string;
    courseId: string;
    courseName: string;
    type: 'Course Fee' | 'PSIRA Fee';
    amount: number;
    dateGenerated: string;
}

const RecordPaymentSchema = z.object({
  studentId: z.string().min(1, 'Please select a student.'),
  amount: z.coerce.number().positive('Amount must be a positive number.'),
  paymentDate: z.string().min(1, 'Payment date is required.'),
  paymentMethod: z.enum(['Cash', 'Card', 'Bank Transfer', 'Other', 'Deposito']),
  notes: z.string().optional(),
  bankReference: z.string().min(1, 'Bank reference is required.'),
  companyReference: z.string().min(1, 'Company reference is required.'),
  paymentSlipDataUri: z.string().optional(),
});

const UpdatePaymentSchema = z.object({
  amount: z.coerce.number().positive('Amount must be a positive number.'),
  paymentDate: z.string().min(1, 'Payment date is required.'),
  paymentMethod: z.enum(['Cash', 'Card', 'Bank Transfer', 'Other', 'Deposito']),
  notes: z.string().optional(),
  bankReference: z.string().min(1, 'Bank reference is required.'),
  companyReference: z.string().min(1, 'Company reference is required.'),
  paymentSlipDataUri: z.string().optional(),
});

export type PaymentActionState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
};

export async function addPayment(prevState: PaymentActionState, formData: FormData): Promise<PaymentActionState> {
  const validatedFields = RecordPaymentSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!validatedFields.success) return { error: 'Invalid data.', errors: validatedFields.error.flatten().fieldErrors };
  
  try {
    const db = await getAdminDb();
    const { studentId, amount, paymentDate, paymentMethod, notes, bankReference, companyReference, paymentSlipDataUri } = validatedFields.data;

    const studentSnap = await db.collection('users').doc(studentId).get();
    if (!studentSnap.exists) return { error: 'Student not found.' };
    const studentData = studentSnap.data()!;
    
    const paymentNumber = await db.runTransaction(async (transaction) => {
        const counterRef = db.collection('counters').doc('payments');
        const counterSnap = await transaction.get(counterRef);
        let newSequence = 1;
        if (counterSnap.exists) newSequence = (Number(counterSnap.data()?.currentNumber) || 0) + 1;
        transaction.set(counterRef, { currentNumber: newSequence }, { merge: true });
        return newSequence;
    });
    
    await db.collection('payments').add({
      studentId, studentName: studentData.name, studentNumber: studentData.studentNumber || 'N/A',
      amount, paymentDate, paymentMethod, notes: notes || '', bankReference, companyReference,
      createdAt: new Date().toISOString(), allocated: false, courses: [], paymentNumber,
      paymentSlipDataUri: paymentSlipDataUri || '',
    });

    revalidatePath('/admin/dashboard/finance');
    return { message: 'Payment recorded successfully.' };
  } catch (e) {
      return { error: 'An unexpected error occurred.' };
  }
}

export async function getPayments(): Promise<Payment[]> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('payments').orderBy('paymentDate', 'desc').get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payment));
    } catch (e) {
        return [];
    }
}

export async function getPaymentById(id: string): Promise<Payment | null> {
    try {
        const db = await getAdminDb();
        const doc = await db.collection('payments').doc(id).get();
        return doc.exists ? { id: doc.id, ...doc.data() } as Payment : null;
    } catch (e) {
        return null;
    }
}

export async function allocatePayment(paymentId: string, prevState: any, formData: FormData) {
    try {
        const db = await getAdminDb();
        const rawData = Object.fromEntries(formData.entries());
        const courseIds = formData.getAll('courseIds[]').map(String);
        
        const paymentRef = db.collection('payments').doc(paymentId);
        const paymentSnap = await paymentRef.get();
        if (!paymentSnap.exists) return { error: 'Payment not found.' };
        
        const paymentData = paymentSnap.data() as Payment;
        const coursesWithPrices = await getCoursesWithCurrentPrices();
        const currentPsiraPrice = await getCurrentPsiraReportPrice();

        let remaining = paymentData.amount;
        const allocationData: AllocatedCourse[] = [];
        const pNum = String(paymentData.paymentNumber || '0').padStart(5, '0');

        for (const cId of courseIds) {
            if (remaining <= 0.001) break;
            const course = coursesWithPrices.find(c => c.id === cId && c.price !== undefined);
            if (!course) continue;

            const amt = Math.min(course.price!, remaining);
            const cCode = course.courseCode || course.id.substring(0, 3);
            allocationData.push({ allocationId: `ALC${pNum}-${cCode}`, courseId: course.id, courseName: course.name, coursePrice: course.price!, allocatedAmount: amt });
            remaining -= amt;

            if (currentPsiraPrice && remaining > 0.001) {
                const psiraAmt = Math.min(currentPsiraPrice.price, remaining);
                allocationData.push({ allocationId: `ALC${pNum}-PSIRA-${cCode}`, courseId: 'PSIRA_REPORT', courseName: `PSIRA Fee (${course.name})`, coursePrice: currentPsiraPrice.price, allocatedAmount: psiraAmt, isPsiraFee: true });
                remaining -= psiraAmt;
            }
        }

        await paymentRef.update({ courses: allocationData, allocated: true, allocatedAt: new Date().toISOString() });
        revalidatePath('/admin/dashboard/finance');
        return { message: 'Payment allocated.' };
    } catch (e) {
        return { error: 'Failed to allocate.' };
    }
}

export async function getAccountsPayable(): Promise<Payable[]> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('accountsPayable').orderBy('dateGenerated', 'desc').get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payable));
    } catch (e) {
        return [];
    }
}

export async function deletePayment(paymentId: string): Promise<PaymentActionState> {
    try {
        const db = await getAdminDb();
        const paymentRef = db.collection('payments').doc(paymentId);
        const snap = await paymentRef.get();
        if (snap.exists && snap.data()?.allocated) return { error: 'Allocated payment cannot be deleted.' };
        await paymentRef.delete();
        revalidatePath('/admin/dashboard/finance');
        return { message: 'Payment deleted.' };
    } catch (e) {
        return { error: 'Failed to delete.' };
    }
}

export async function getStudentCreditBalance(studentId: string): Promise<number> {
    try {
        const db = await getAdminDb();
        const paymentsSnap = await db.collection('payments').where('studentId', '==', studentId).get();
        const totalPaid = paymentsSnap.docs.reduce((sum, doc) => sum + (doc.data().amount || 0), 0);
        const totalAllocated = paymentsSnap.docs.reduce((sum, doc) => {
            const courses = doc.data().courses || [];
            return sum + courses.reduce((s: number, c: any) => s + (c.allocatedAmount || 0), 0);
        }, 0);
        return Math.max(0, totalPaid - totalAllocated);
    } catch (e) {
        return 0;
    }
}

export async function processRefund(prevState: any, formData: FormData) {
    try {
        const db = await getAdminDb();
        const data = Object.fromEntries(formData.entries());
        const studentId = data.studentId as string;
        const refundAmount = Number(data.refundAmount);

        const studentSnap = await db.collection('users').doc(studentId).get();
        const student = studentSnap.data()!;

        await db.collection('refunds').add({
            studentId, studentName: student.name, studentNumber: student.studentNumber || 'N/A',
            refundAmount, refundDate: new Date().toISOString(), createdAt: new Date().toISOString(),
            notes: data.notes as string,
        });
        
        await db.collection('payments').add({
            studentId, studentName: student.name, studentNumber: student.studentNumber || 'N/A',
            amount: -refundAmount, paymentDate: new Date().toISOString(), paymentMethod: 'Other',
            notes: `Refund processed: ${data.notes}`, bankReference: 'REFUND', companyReference: 'REFUND',
            allocated: true, courses: [], createdAt: new Date().toISOString(),
        });

        revalidatePath('/admin/dashboard/finance');
        return { message: 'Refund processed.' };
    } catch (e) {
        return { error: 'Refund failed.' };
    }
}

export async function applyDeduction(prevState: any, formData: FormData) {
    try {
        const db = await getAdminDb();
        const studentId = formData.get('studentId') as string;
        const deductionIds = formData.getAll('deductionIds').map(String);
        
        const studentSnap = await db.collection('users').doc(studentId).get();
        if (!studentSnap.exists) return { error: 'Student not found.' };
        const student = studentSnap.data()!;

        let totalDeducted = 0;
        const deductionNotes: string[] = [];

        for (const dId of deductionIds) {
            const dSnap = await db.collection('masterDeductions').doc(dId).get();
            if (dSnap.exists) {
                const dData = dSnap.data()!;
                totalDeducted += dData.amount;
                deductionNotes.push(dData.name);
            }
        }

        if (totalDeducted === 0) return { error: 'No deductions applied.' };

        await db.collection('payments').add({
            studentId, studentName: student.name, studentNumber: student.studentNumber || 'N/A',
            amount: -totalDeducted, paymentDate: new Date().toISOString(), paymentMethod: 'Other',
            notes: `Deduction: ${deductionNotes.join(', ')}. ${formData.get('notes') || ''}`,
            bankReference: 'DEDUCTION', companyReference: 'DEDUCTION', allocated: true, courses: [],
            createdAt: new Date().toISOString(),
        });

        revalidatePath('/admin/dashboard/finance');
        return { message: 'Deductions applied.' };
    } catch (e) {
        return { error: 'Failed to apply deductions.' };
    }
}

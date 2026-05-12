'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { getCoursesWithCurrentPrices } from '../prices/actions';
import { getCurrentPsiraReportPrice } from '../psira-prices/actions';

// Helper function to initialize Firebase Admin SDK
function initializeAdminApp() {
    if (admin.apps.length === 0) {
        const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (serviceAccountString) {
            try {
                const serviceAccount = JSON.parse(serviceAccountString);
                admin.initializeApp({
                    credential: admin.credential.cert(serviceAccount),
                });
            } catch (error) {
                console.error('Firebase Admin SDK initialization error:', error);
            }
        } else {
            admin.initializeApp();
        }
    }
    return admin;
}

// --- Types ---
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

export type PsiraFeePayable = {
    id: string;
    studentId: string;
    studentName: string;
    studentNumber?: string;
    courseName: string;
    classCode: string;
    enrolledAt?: string;
    feeAmount: number;
};

// --- Schemas ---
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

const ProcessRefundSchema = z.object({
    studentId: z.string().min(1),
    refundedById: z.string().min(1),
    notes: z.string().optional(),
    creditBalance: z.coerce.number(),
    refundType: z.enum(['standard', 'full', 'custom']),
    refundTo: z.enum(['student', 'company']),
    deductionPercentage: z.coerce.number().optional(),
    deductionAmount: z.coerce.number().optional(),
    customAmount: z.coerce.number().optional(),
    refundAmount: z.coerce.number(),
});

const AllocationSchema = z.object({
  courseIds: z.array(z.string()).min(1, { message: 'Please select at least one course to allocate.' }),
});

// --- State Types ---
export type PaymentActionState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
};

export type AllocationState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
}

export type RefundActionState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
}

// --- Server Actions ---

export async function addPayment(prevState: PaymentActionState, formData: FormData): Promise<PaymentActionState> {
  const validatedFields = RecordPaymentSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!validatedFields.success) {
    return { error: 'Invalid payment data provided.', errors: validatedFields.error.flatten().fieldErrors };
  }
  
  const { studentId, amount, paymentDate, paymentMethod, notes, bankReference, companyReference, paymentSlipDataUri } = validatedFields.data;

  try {
    const adminApp = initializeAdminApp();
    const db = adminApp.firestore();

    const studentSnap = await db.collection('users').doc(studentId).get();
    if (!studentSnap.exists) return { error: 'Selected student not found.' };
    const studentData = studentSnap.data()!;
    
    const paymentNumber = await db.runTransaction(async (transaction) => {
        const counterRef = db.collection('counters').doc('payments');
        const counterSnap = await transaction.get(counterRef);
        let newSequence = 1;
        if (counterSnap.exists) {
            newSequence = (Number(counterSnap.data()?.currentNumber) || 0) + 1;
        }
        transaction.set(counterRef, { currentNumber: newSequence }, { merge: true });
        return newSequence;
    });
    
    const paymentData = {
      studentId,
      studentName: studentData.name,
      studentNumber: studentData.studentNumber || 'N/A',
      amount,
      paymentDate,
      paymentMethod,
      notes: notes || '',
      bankReference,
      companyReference,
      createdAt: new Date().toISOString(),
      allocated: false,
      courses: [],
      paymentNumber,
      paymentSlipDataUri: paymentSlipDataUri || '',
    };

    await db.collection('payments').add(paymentData);
    revalidatePath('/admin/dashboard/finance');
    return { message: `Payment of ${amount.toFixed(2)} for ${studentData.name} has been successfully recorded.` };
  } catch (e) {
      console.error('Error adding payment:', e);
      return { error: 'An unexpected error occurred.' };
  }
}

export async function getPayments(): Promise<Payment[]> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const snapshot = await db.collection('payments').orderBy('paymentDate', 'desc').get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payment));
    } catch (e) {
        console.error('Error fetching payments:', e);
        return [];
    }
}

export async function getPaymentById(id: string): Promise<Payment | null> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const doc = await db.collection('payments').doc(id).get();
        if (!doc.exists) return null;
        return { id: doc.id, ...doc.data() } as Payment;
    } catch (e) {
        console.error('Error fetching payment by ID:', e);
        return null;
    }
}

export async function allocatePayment(paymentId: string, prevState: AllocationState, formData: FormData): Promise<AllocationState> {
    const rawData = Object.fromEntries(formData.entries());
    const courseIds = (rawData['courseIds[]'] ? (Array.isArray(rawData['courseIds[]']) ? rawData['courseIds[]'] : [rawData['courseIds[]']]) : []).map(String);
    const validatedFields = AllocationSchema.safeParse({ courseIds });

    if (!validatedFields.success) return { error: 'Invalid allocation data.', errors: validatedFields.error.flatten().fieldErrors };

    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const paymentRef = db.collection('payments').doc(paymentId);
        const paymentSnap = await paymentRef.get();
        if (!paymentSnap.exists) return { error: 'Payment not found.' };
        
        const paymentData = paymentSnap.data() as Payment;
        const paymentAmount = paymentData.amount;
        const coursesWithPrices = await getCoursesWithCurrentPrices();
        const currentPsiraPrice = await getCurrentPsiraReportPrice();

        let remainingPayment = paymentAmount;
        const allocationData: AllocatedCourse[] = [];
        const paymentNumberStr = String(paymentData.paymentNumber || '0').padStart(5, '0');

        for (const courseId of courseIds) {
            if (remainingPayment <= 0.001) break;
            const course = coursesWithPrices.find(c => c.id === courseId && c.price !== undefined);
            if (!course) continue;

            const coursePrice = course.price!;
            const amountToAllocate = Math.min(coursePrice, remainingPayment);
            const courseCodePart = course.courseCode || course.id.substring(0, 3);
            const allocationId = `ALC${paymentNumberStr}-${courseCodePart}`.toUpperCase();

            allocationData.push({
                allocationId,
                courseId: course.id,
                courseName: course.name,
                coursePrice: coursePrice,
                allocatedAmount: amountToAllocate,
            });
            remainingPayment -= amountToAllocate;

            if (currentPsiraPrice && remainingPayment > 0.001) {
                const psiraFee = currentPsiraPrice.price;
                const psiraAmountToAllocate = Math.min(psiraFee, remainingPayment);
                const psiraAllocationId = `ALC${paymentNumberStr}-PSIRA-${courseCodePart}`.toUpperCase();
                
                allocationData.push({
                    allocationId: psiraAllocationId,
                    courseId: 'PSIRA_REPORT',
                    courseName: `PSIRA Course Report Fee for ${course.name}`,
                    coursePrice: psiraFee,
                    allocatedAmount: psiraAmountToAllocate,
                    isPsiraFee: true,
                });
                remainingPayment -= psiraAmountToAllocate;
            }
        }

        await paymentRef.update({
            courses: allocationData,
            allocated: true,
            allocatedAt: new Date().toISOString(),
        });

        revalidatePath('/admin/dashboard/finance');
        return { message: 'Payment allocated successfully.' };
    } catch (e) {
        console.error('Error allocating payment:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function updatePayment(paymentId: string, prevState: PaymentActionState, formData: FormData): Promise<PaymentActionState> {
  const validatedFields = UpdatePaymentSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!validatedFields.success) return { error: 'Invalid payment data provided.', errors: validatedFields.error.flatten().fieldErrors };

  const { amount: newAmount, paymentSlipDataUri, ...otherData } = validatedFields.data;

  try {
    const adminApp = initializeAdminApp();
    const db = adminApp.firestore();
    const paymentRef = db.collection('payments').doc(paymentId);
    const paymentSnap = await paymentRef.get();
    if (!paymentSnap.exists) return { error: 'Payment not found.' };

    const paymentData = paymentSnap.data() as Payment;
    const updateData: any = { ...otherData, amount: newAmount };
    if (paymentSlipDataUri) updateData.paymentSlipDataUri = paymentSlipDataUri;

    if (paymentData.allocated && paymentData.amount !== newAmount) {
        let remainingPayment = newAmount;
        const newAllocationData: AllocatedCourse[] = [];
        const coursesToReallocate = (paymentData.courses || []);

        for (const allocation of coursesToReallocate) {
            if (remainingPayment <= 0.001) break;
            const amountToAllocate = Math.min(allocation.coursePrice, remainingPayment);
            newAllocationData.push({ ...allocation, allocatedAmount: amountToAllocate });
            remainingPayment -= amountToAllocate;
        }
        updateData.courses = newAllocationData;
    }

    await paymentRef.update(updateData);
    revalidatePath('/admin/dashboard/finance');
    return { message: 'Payment updated successfully.' };
  } catch (e) {
      console.error('Error updating payment:', e);
      return { error: 'An unexpected error occurred.' };
  }
}

export async function deletePayment(paymentId: string): Promise<PaymentActionState> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const paymentRef = db.collection('payments').doc(paymentId);
        const paymentSnap = await paymentRef.get();
        if (!paymentSnap.exists) return { error: 'Payment not found.' };
        if (paymentSnap.data()?.allocated) return { error: 'Cannot delete allocated payment.' };
        
        await paymentRef.delete();
        revalidatePath('/admin/dashboard/finance');
        return { message: 'Payment deleted successfully.' };
    } catch (e) {
        console.error('Error deleting payment:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getStudentCreditBalance(studentId: string): Promise<number> {
    if (!studentId) return 0;
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const paymentsSnap = await db.collection('payments').where('studentId', '==', studentId).get();
        const studentPayments = paymentsSnap.docs.map(doc => doc.data() as Payment);
        const totalPaid = studentPayments.reduce((sum, p) => sum + p.amount, 0);
        const allocatedCourses = studentPayments.flatMap(p => p.courses || []);
        const totalAllocated = allocatedCourses.reduce((sum, a) => sum + a.allocatedAmount, 0);
        const credit = totalPaid - totalAllocated;
        return credit > 0 ? credit : 0;
    } catch (e) {
        console.error(`Error calculating credit balance:`, e);
        return 0;
    }
}

export async function processRefund(prevState: RefundActionState, formData: FormData): Promise<RefundActionState> {
    const validatedFields = ProcessRefundSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!validatedFields.success) return { error: 'Invalid refund data.', errors: validatedFields.error.flatten().fieldErrors };

    const { studentId, refundedById, creditBalance, refundType, refundTo, refundAmount, notes } = validatedFields.data;

    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const [studentSnap, employeeSnap] = await Promise.all([
            db.collection('users').doc(studentId).get(),
            db.collection('users').doc(refundedById).get()
        ]);

        if (!studentSnap.exists) return { error: 'Student not found.' };
        const student = studentSnap.data()!;
        const employee = employeeSnap.data()!;

        const refundData = {
            studentId, studentName: student.name, studentNumber: student.studentNumber || 'N/A',
            creditBalance, refundType, refundTo, deductionPercentage: validatedFields.data.deductionPercentage,
            deductionAmount: validatedFields.data.deductionAmount, customAmount: validatedFields.data.customAmount,
            refundAmount, refundDate: new Date().toISOString(), refundedById, refundedByName: employee.name,
            createdAt: new Date().toISOString(),
        };

        await db.collection('refunds').add(refundData);
        
        const amountToDebit = refundType === 'full' ? refundAmount : creditBalance;
        const negativePaymentData = {
            studentId, studentName: student.name, studentNumber: student.studentNumber || 'N/A',
            amount: -amountToDebit, paymentDate: new Date().toISOString(), paymentMethod: 'Other',
            notes: `Refund processed. Type: ${refundType}. To: ${refundTo}. Amount: ${refundAmount.toFixed(2)}.`,
            bankReference: 'REFUND', companyReference: 'REFUND', createdAt: new Date().toISOString(),
            allocated: true, courses: [],
        };
        await db.collection('payments').add(negativePaymentData);

        revalidatePath('/admin/dashboard/finance');
        return { message: `Refund of ${refundAmount.toFixed(2)} processed successfully.` };
    } catch (e) {
        console.error('Error processing refund:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getRefunds(): Promise<Refund[]> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const snapshot = await db.collection('refunds').orderBy('refundDate', 'desc').get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Refund));
    } catch (e) {
        console.error('Error fetching refunds:', e);
        return [];
    }
}

export async function getAccountsPayable(): Promise<Payable[]> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const snapshot = await db.collection('accountsPayable').orderBy('dateGenerated', 'desc').get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payable));
    } catch (e) {
        console.error('Error fetching accounts payable:', e);
        return [];
    }
}

export async function deleteAllocation(paymentId: string, allocationId: string): Promise<PaymentActionState> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const paymentRef = db.collection('payments').doc(paymentId);
        const paymentSnap = await paymentRef.get();
        if (!paymentSnap.exists) return { error: 'Payment not found.' };
        
        const paymentData = paymentSnap.data() as Payment;
        const updatedCourses = (paymentData.courses || []).filter(c => c.allocationId !== allocationId);
        const isNowUnallocated = updatedCourses.length === 0;
        
        await paymentRef.update({
            courses: updatedCourses,
            allocated: !isNowUnallocated,
            ...(isNowUnallocated && { allocatedAt: null }),
        });

        revalidatePath('/admin/dashboard/finance');
        return { message: 'Allocation successfully deleted.' };
    } catch (e) {
        console.error('Error deleting allocation:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getPsiraFeesPayableHistory(): Promise<PsiraFeePayable[]> {
    try {
        const payables = await getAccountsPayable();
        return payables.filter(p => p.type === 'PSIRA Fee').map(p => ({
            id: p.id, studentId: p.studentId, studentName: p.studentName, studentNumber: p.studentNumber,
            courseName: p.courseName, classCode: p.classCode, enrolledAt: p.dateGenerated, feeAmount: p.amount,
        }));
    } catch (e) {
        console.error('Error fetching PSIRA fees payable:', e);
        return [];
    }
}

export async function getPaymentsForStudent(studentId: string): Promise<Payment[]> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const snapshot = await db.collection('payments').where('studentId', '==', studentId).orderBy('paymentDate', 'desc').get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payment));
    } catch (e) {
        console.error('Error fetching payments for student:', e);
        return [];
    }
}

export async function getCourseBalancesForStudent(studentId: string, currentPaymentId?: string): Promise<Map<string, number>> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        
        // 1. Get all enrollments (liabilities)
        const payablesSnap = await db.collection('accountsPayable').where('studentId', '==', studentId).get();
        const balances = new Map<string, number>();
        
        payablesSnap.forEach(doc => {
            const data = doc.data();
            const key = data.type === 'PSIRA Fee' ? `PSIRA_${data.courseId}` : data.courseId;
            balances.set(key, (balances.get(key) || 0) + data.amount);
        });

        // 2. Subtract all previous allocations
        const paymentsSnap = await db.collection('payments').where('studentId', '==', studentId).get();
        paymentsSnap.forEach(doc => {
            if (currentPaymentId && doc.id === currentPaymentId) return;
            const data = doc.data() as Payment;
            (data.courses || []).forEach(alloc => {
                const key = alloc.isPsiraFee ? `PSIRA_${alloc.courseId}` : alloc.courseId;
                if (balances.has(key)) {
                    balances.set(key, Math.max(0, balances.get(key)! - alloc.allocatedAmount));
                }
            });
        });

        return balances;
    } catch (e) {
        console.error("Error calculating course balances:", e);
        return new Map();
    }
}

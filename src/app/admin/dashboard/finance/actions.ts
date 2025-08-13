

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, query, orderBy, updateDoc, where, runTransaction, deleteDoc, writeBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { UserData } from '../actions';
import { getCoursesWithCurrentPrices, type CourseWithPrice } from '../prices/actions';
import { getCourseById, getCourses } from '../courses/actions';
import { format, parseISO } from 'date-fns';
import { getCurrentPsiraReportPrice } from '../psira-prices/actions';
import { getDeductionById } from '@/app/admin/dashboard/settings/deductions/actions';
import { getClasses, type ClassData } from '../classes/actions';

// --- Types ---
export type AllocatedCourse = {
    allocationId: string;
    courseId: string; // Will be 'PSIRA_REPORT' for PSIRA fees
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
  paymentMethod: z.enum(['Cash', 'Card', 'Bank Transfer', 'Other', 'Deposito'], {
    required_error: 'Please select a payment method.',
  }),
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
    studentId: z.string().min(1, 'A student must be selected.'),
    refundedById: z.string().min(1, 'Please select the employee processing the refund.'),
    notes: z.string().optional(),
    creditBalance: z.coerce.number(),
    
    refundType: z.enum(['standard', 'full', 'custom']),
    refundTo: z.enum(['student', 'company']),
    
    // Optional fields based on refundType
    deductionPercentage: z.coerce.number().optional(),
    deductionAmount: z.coerce.number().optional(),
    customAmount: z.coerce.number().optional(),

    refundAmount: z.coerce.number(),
}).refine(data => {
    if (data.refundType === 'custom' && data.customAmount !== undefined) {
        return data.customAmount <= data.creditBalance;
    }
    return true;
}, {
    message: 'Custom refund amount cannot exceed the credit balance.',
    path: ['customAmount'],
});

const AllocationSchema = z.object({
  courseIds: z.array(z.string()).min(1, { message: 'Please select at least one course to allocate.' }),
});

const DeductionApplicationSchema = z.object({
  studentId: z.string().min(1, 'A student must be selected.'),
  deductedById: z.string().min(1, 'Please select the employee applying the deduction.'),
  deductionIds: z.array(z.string()).min(1, 'Please select at least one deduction type.'),
  notes: z.string().optional(),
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

export type DeductionApplicationState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
}


// --- Server Actions ---

export async function addPayment(prevState: PaymentActionState, formData: FormData): Promise<PaymentActionState> {
  const validatedFields = RecordPaymentSchema.safeParse(
    Object.fromEntries(formData.entries())
  );
  
  if (!validatedFields.success) {
    return {
      error: 'Invalid payment data provided.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  const { studentId, amount, paymentDate, paymentMethod, notes, bankReference, companyReference, paymentSlipDataUri } = validatedFields.data;

  try {
    const studentRef = doc(firestore, 'users', studentId);
    const studentSnap = await getDoc(studentRef);

    if (!studentSnap.exists()) {
      return { error: 'Selected student not found.' };
    }
    const studentData = studentSnap.data() as UserData;
    
    const paymentNumber = await runTransaction(firestore, async (transaction) => {
        const counterRef = doc(firestore, 'counters', 'payments');
        const counterSnap = await transaction.get(counterRef);
        
        let newSequence = 1;
        if (counterSnap.exists()) {
            newSequence = (Number(counterSnap.data().currentNumber) || 0) + 1;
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

    await addDoc(collection(firestore, 'payments'), paymentData);
    
    revalidatePath('/admin/dashboard/finance');
    return { message: `Payment of ${amount.toFixed(2)} for ${studentData.name} has been successfully recorded.` };
  } catch (e) {
      console.error('Error adding payment:', e);
      if (e instanceof Error && e.message.includes('permission-denied')) {
          return { error: 'Database permission denied.' };
      }
      return { error: 'An unexpected error occurred.' };
  }
}

export async function getPayments(): Promise<Payment[]> {
    try {
        const paymentsRef = collection(firestore, 'payments');
        const q = query(paymentsRef, orderBy('paymentDate', 'desc'));
        const paymentsSnapshot = await getDocs(q);

        const paymentsList = paymentsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
            } as Payment;
        });
        return paymentsList;
    } catch (e) {
        console.error('Error fetching payments:', e);
        return [];
    }
}

export async function getPaymentById(id: string): Promise<Payment | null> {
    try {
        const paymentRef = doc(firestore, 'payments', id);
        const docSnap = await getDoc(paymentRef);
        if (!docSnap.exists()) return null;
        return { id: docSnap.id, ...docSnap.data() } as Payment;
    } catch (e) {
        console.error('Error fetching payment by ID:', e);
        return null;
    }
}

export async function allocatePayment(paymentId: string, prevState: AllocationState, formData: FormData): Promise<AllocationState> {
    const rawData = Object.fromEntries(formData.entries());
    const courseIds = (rawData['courseIds[]'] ? (Array.isArray(rawData['courseIds[]']) ? rawData['courseIds[]'] : [rawData['courseIds[]']]) : []).map(String);

    const validatedFields = AllocationSchema.safeParse({ courseIds });

    if (!validatedFields.success) {
        return {
            error: 'Invalid allocation data.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const paymentRef = doc(firestore, 'payments', paymentId);
        const paymentSnap = await getDoc(paymentRef);
        if (!paymentSnap.exists()) {
            return { error: 'Payment not found.' };
        }
        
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

            // Handle PSIRA fee if there's a valid price. It's now mandatory.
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

        await updateDoc(paymentRef, {
            courses: allocationData,
            allocated: true,
            allocatedAt: new Date().toISOString(),
        });

        revalidatePath('/admin/dashboard/finance');
        revalidatePath(`/admin/dashboard/finance/allocate/${paymentId}`);
        revalidatePath(`/admin/dashboard/finance/allocate/${paymentId}/view`);
        return { message: 'Payment allocated successfully.' };
    } catch (e) {
        console.error('Error allocating payment:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
          return { error: 'Database permission denied.' };
      }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function updatePayment(paymentId: string, prevState: PaymentActionState, formData: FormData): Promise<PaymentActionState> {
  const validatedFields = UpdatePaymentSchema.safeParse(
    Object.fromEntries(formData.entries())
  );
  
  if (!validatedFields.success) {
    return {
      error: 'Invalid payment data provided.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { amount: newAmount, paymentSlipDataUri, ...otherData } = validatedFields.data;

  try {
    const paymentRef = doc(firestore, 'payments', paymentId);
    const paymentSnap = await getDoc(paymentRef);
    if (!paymentSnap.exists()) {
        return { error: 'Payment not found.' };
    }

    const paymentData = paymentSnap.data() as Payment;

    const updateData: any = {
        ...otherData,
        amount: newAmount,
    };
    
    if (paymentSlipDataUri) {
        updateData.paymentSlipDataUri = paymentSlipDataUri;
    }

    // Re-allocation logic simplified for amount change
    if (paymentData.allocated && paymentData.amount !== newAmount) {
        let remainingPayment = newAmount;
        const newAllocationData: AllocatedCourse[] = [];
        
        const coursesToReallocate = (paymentData.courses || []);

        for (const allocation of coursesToReallocate) {
            if (remainingPayment <= 0.001) break;
            
            const amountToAllocate = Math.min(allocation.coursePrice, remainingPayment);

            newAllocationData.push({
                ...allocation,
                allocatedAmount: amountToAllocate,
            });

            remainingPayment -= amountToAllocate;
        }
        updateData.courses = newAllocationData;
    }

    await updateDoc(paymentRef, updateData);
    
    revalidatePath('/admin/dashboard/finance');
    revalidatePath(`/admin/dashboard/finance/${paymentId}/edit`);
    revalidatePath(`/admin/dashboard/finance/allocate/${paymentId}/view`);
    return { message: 'Payment updated successfully. Allocations have been automatically adjusted if applicable.' };
  } catch (e) {
      console.error('Error updating payment:', e);
      if (e instanceof Error && e.message.includes('permission-denied')) {
          return { error: 'Database permission denied.' };
      }
      return { error: 'An unexpected error occurred.' };
  }
}

export async function deletePayment(paymentId: string): Promise<PaymentActionState> {
    try {
        const paymentRef = doc(firestore, 'payments', paymentId);
        const paymentSnap = await getDoc(paymentRef);

        if (!paymentSnap.exists()) {
            return { error: 'Payment not found.' };
        }
        
        await deleteDoc(paymentRef);
        revalidatePath('/admin/dashboard/finance');
        return { message: 'Payment deleted successfully.' };
    } catch (e) {
        console.error('Error deleting payment:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
          return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getFullyPaidCourseIdsForStudent(studentId: string, paymentIdToExclude?: string): Promise<Set<string>> {
    const fullyPaidCourseIds = new Set<string>();
    if (!studentId) {
        return fullyPaidCourseIds;
    }

    try {
        const paymentsRef = collection(firestore, 'payments');
        const q = query(
            paymentsRef, 
            where('studentId', '==', studentId), 
            where('allocated', '==', true)
        );
        const paymentsSnapshot = await getDocs(q);

        const coursePaymentTotals = new Map<string, number>();
        paymentsSnapshot.forEach(doc => {
            if (doc.id === paymentIdToExclude) {
                return;
            }
            const payment = doc.data() as Payment;
            (payment.courses || []).forEach(allocation => {
                const currentTotal = coursePaymentTotals.get(allocation.courseId) || 0;
                coursePaymentTotals.set(allocation.courseId, currentTotal + allocation.allocatedAmount);
            });
        });
        
        const coursesWithCurrentPrices = await getCoursesWithCurrentPrices();
        const currentPricesMap = new Map<string, { price: number }>();
        coursesWithCurrentPrices.forEach(course => {
            if (course.price !== undefined) {
                currentPricesMap.set(course.id, { price: course.price });
            }
        });

        for (const [courseId, totalPaid] of coursePaymentTotals.entries()) {
            const courseInfo = currentPricesMap.get(courseId);
            if (courseInfo) {
                if (totalPaid >= courseInfo.price - 0.001) {
                    fullyPaidCourseIds.add(courseId);
                }
            }
        }

    } catch (e) {
        console.error('Error fetching fully paid courses for student:', e);
    }
    
    return fullyPaidCourseIds;
}


export async function getCourseBalancesForStudent(studentId: string, paymentIdToExclude?: string): Promise<Map<string, number>> {
    const courseBalances = new Map<string, number>();
    if (!studentId) {
        return courseBalances;
    }

    try {
        const paymentsRef = collection(firestore, 'payments');
        const q = query(paymentsRef, where('studentId', '==', studentId), where('allocated', '==', true));
        const paymentsSnapshot = await getDocs(q);

        const coursePaymentTotals = new Map<string, number>();
        paymentsSnapshot.forEach(doc => {
            if (doc.id === paymentIdToExclude) return;
            const payment = doc.data() as Payment;
            (payment.courses || []).forEach(allocation => {
                if(allocation.isPsiraFee) return; // Don't count PSIRA payments towards course balance
                const currentTotal = coursePaymentTotals.get(allocation.courseId) || 0;
                coursePaymentTotals.set(allocation.courseId, currentTotal + allocation.allocatedAmount);
            });
        });

        const coursesWithCurrentPrices = await getCoursesWithCurrentPrices();

        for (const course of coursesWithCurrentPrices) {
            if (course.price !== undefined) {
                const totalPaidForCourseFee = coursePaymentTotals.get(course.id) || 0;
                const balance = course.price - totalPaidForCourseFee;
                courseBalances.set(course.id, balance);
            }
        }
    } catch (e) {
        console.error('Error fetching course balances for student:', e);
    }
    
    return courseBalances;
}

export async function getPaymentsForStudent(studentId: string): Promise<Payment[]> {
    if (!studentId) return [];
    try {
        const paymentsRef = collection(firestore, 'payments');
        const q = query(
            paymentsRef,
            where('studentId', '==', studentId)
        );
        const paymentsSnapshot = await getDocs(q);

        const paymentsList = paymentsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
            } as Payment;
        });
        
        paymentsList.sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());

        return paymentsList;
    } catch (e) {
        console.error('Error fetching payments for student:', e);
        return [];
    }
}

export async function getStudentCreditBalance(studentId: string): Promise<number> {
    if (!studentId) return 0;

    try {
        const studentPayments = await getPaymentsForStudent(studentId);
        const totalPaid = studentPayments.reduce((sum, p) => sum + p.amount, 0);

        const allocatedCourses = studentPayments.flatMap(p => p.courses || []);
        const totalAllocated = allocatedCourses.reduce((sum, a) => sum + a.allocatedAmount, 0);

        const credit = totalPaid - totalAllocated;
        return credit > 0 ? credit : 0;
    } catch (e) {
        console.error(`Error calculating credit balance for student ${studentId}:`, e);
        return 0;
    }
}

export async function processRefund(prevState: RefundActionState, formData: FormData): Promise<RefundActionState> {
    const rawData = Object.fromEntries(formData.entries());
    const validatedFields = ProcessRefundSchema.safeParse(rawData);

    if (!validatedFields.success) {
        console.error("Refund validation failed:", validatedFields.error.flatten().fieldErrors);
        return { error: 'Invalid refund data.', errors: validatedFields.error.flatten().fieldErrors };
    }

    const { 
        studentId, 
        refundedById, 
        creditBalance, 
        refundType, 
        refundTo,
        refundAmount,
        notes 
    } = validatedFields.data;

    try {
        const [studentSnap, employeeSnap] = await Promise.all([
            getDoc(doc(firestore, 'users', studentId)),
            getDoc(doc(firestore, 'users', refundedById))
        ]);

        if (!studentSnap.exists()) return { error: 'Student not found.' };
        if (!employeeSnap.exists()) return { error: 'Refunding employee not found.' };

        const student = studentSnap.data() as UserData;
        const employee = employeeSnap.data() as UserData;

        const refundData: Omit<Refund, 'id'> = {
            studentId,
            studentName: student.name,
            studentNumber: student.studentNumber || 'N/A',
            creditBalance,
            refundType,
            refundTo,
            deductionPercentage: validatedFields.data.deductionPercentage,
            deductionAmount: validatedFields.data.deductionAmount,
            customAmount: validatedFields.data.customAmount,
            refundAmount,
            notes: notes || '',
            refundDate: new Date().toISOString(),
            refundedById,
            refundedByName: employee.name,
            createdAt: new Date().toISOString(),
        };

        await addDoc(collection(firestore, 'refunds'), refundData);
        
        const amountToDebit = refundType === 'full' ? refundAmount : creditBalance;
        
        const negativePaymentData = {
            studentId,
            studentName: student.name,
            studentNumber: student.studentNumber || 'N/A',
            amount: -amountToDebit, // Negative amount
            paymentDate: new Date().toISOString(),
            paymentMethod: 'Other',
            notes: `Refund processed. Type: ${refundType}. To: ${refundTo}. Amount: ${refundAmount.toFixed(2)}.`,
            bankReference: 'REFUND',
            companyReference: 'REFUND',
            createdAt: new Date().toISOString(),
            allocated: true, // Mark as allocated to prevent further action
            courses: [],
        };
        await addDoc(collection(firestore, 'payments'), negativePaymentData);

        revalidatePath('/admin/dashboard/finance');
        revalidatePath('/admin/dashboard/finance/refunds');
        revalidatePath('/admin/dashboard/finance/refund-history');

        return { message: `Refund of ${refundAmount.toFixed(2)} for ${student.name} processed successfully.` };
    } catch (e) {
        console.error('Error processing refund:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
          return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}


export async function getRefunds(): Promise<Refund[]> {
    try {
        const refundsRef = collection(firestore, 'refunds');
        const q = query(refundsRef, orderBy('refundDate', 'desc'));
        const refundsSnapshot = await getDocs(q);

        return refundsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Refund));
    } catch (e) {
        console.error('Error fetching refunds:', e);
        return [];
    }
}

export async function applyDeduction(prevState: DeductionApplicationState, formData: FormData): Promise<DeductionApplicationState> {
    const rawData = Object.fromEntries(formData.entries());
    const deductionIds = Array.isArray(rawData.deductionIds) ? rawData.deductionIds : [rawData.deductionIds].filter(Boolean);
    
    const validatedFields = DeductionApplicationSchema.safeParse({ 
        ...rawData,
        deductionIds
    });

    if (!validatedFields.success) {
        return { error: 'Invalid deduction data.', errors: validatedFields.error.flatten().fieldErrors };
    }
    
    const { studentId, deductedById, deductionIds: selectedIds, notes } = validatedFields.data;

    try {
        const [studentSnap, employeeSnap] = await Promise.all([
            getDoc(doc(firestore, 'users', studentId)),
            getDoc(doc(firestore, 'users', deductedById)),
        ]);

        if (!studentSnap.exists()) return { error: 'Student not found.' };
        if (!employeeSnap.exists()) return { error: 'Deducting employee not found.' };
        
        const student = studentSnap.data() as UserData;
        const creditBalance = await getStudentCreditBalance(studentId);

        const deductionDocs = await Promise.all(selectedIds.map(id => getDeductionById(id)));
        const deductions = deductionDocs.filter(d => d !== null);

        if (deductions.length !== selectedIds.length) {
            return { error: 'One or more selected deductions were not found.' };
        }
        
        const totalDeductionAmount = deductions.reduce((sum, d) => sum + (d?.amount || 0), 0);

        if (creditBalance < totalDeductionAmount) {
            return { error: `Cannot apply deduction. Student credit of R${creditBalance.toFixed(2)} is less than total deduction of R${totalDeductionAmount.toFixed(2)}.`};
        }

        const deductionNames = deductions.map(d => d?.name).join(', ');
        
        const negativePaymentData = {
            studentId,
            studentName: student.name,
            studentNumber: student.studentNumber || 'N/A',
            amount: -totalDeductionAmount,
            paymentDate: new Date().toISOString(),
            paymentMethod: 'Other',
            notes: `Deduction(s) applied: ${deductionNames}. ${notes || ''}`.trim(),
            bankReference: 'DEDUCTION',
            companyReference: 'DEDUCTION',
            createdAt: new Date().toISOString(),
            allocated: true,
            courses: [],
        };
        await addDoc(collection(firestore, 'payments'), negativePaymentData);
        
        revalidatePath('/admin/dashboard/finance');
        revalidatePath('/admin/dashboard/finance/deductions');
        revalidatePath('/admin/dashboard/finance/deduction-history');

        return { message: `Total deduction of R${totalDeductionAmount.toFixed(2)} for ${student.name} applied successfully.` };
    } catch (e) {
        console.error('Error applying deduction:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
          return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getDeductionPayments(): Promise<Payment[]> {
    try {
        const paymentsRef = collection(firestore, 'payments');
        const q = query(
            paymentsRef, 
            where('bankReference', '==', 'DEDUCTION'),
            orderBy('paymentDate', 'desc')
        );
        const paymentsSnapshot = await getDocs(q);

        const paymentsList = paymentsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
            } as Payment;
        });
        return paymentsList;
    } catch (e) {
        console.error('Error fetching deduction payments:', e);
        return [];
    }
}

export async function getPsiraFeePayments(): Promise<Payment[]> {
    try {
        const paymentsRef = collection(firestore, 'payments');
        const q = query(paymentsRef, where('allocated', '==', true));
        const querySnapshot = await getDocs(q);

        const paymentsList: Payment[] = [];
        querySnapshot.forEach(doc => {
            const data = doc.data() as Payment;
            if (data.courses?.some(c => c.isPsiraFee)) {
                paymentsList.push({ id: doc.id, ...data });
            }
        });
        
        paymentsList.sort((a, b) => {
             const dateA = a.allocatedAt ? new Date(a.allocatedAt) : new Date(0);
             const dateB = b.allocatedAt ? new Date(b.allocatedAt) : new Date(0);
             return dateB.getTime() - dateA.getTime();
        });


        return paymentsList;
    } catch (e) {
        console.error('Error fetching PSIRA fee payments:', e);
        return [];
    }
}

export async function createPayableRecord(batch: ReturnType<typeof writeBatch>, student: UserData, classData: ClassData): Promise<void> {
    const payablesRef = collection(firestore, 'accountsPayable');
    const coursesWithPrices = await getCoursesWithCurrentPrices();
    const currentPsiraPrice = await getCurrentPsiraReportPrice();
    const dateGenerated = new Date().toISOString();

    const courseInfo = coursesWithPrices.find(c => c.id === classData.courseId);

    // Create payable for course fee
    if (courseInfo?.price && courseInfo.price > 0) {
        const coursePayableRef = doc(payablesRef);
        batch.set(coursePayableRef, {
            studentId: student.id,
            studentName: student.name,
            studentNumber: student.studentNumber,
            classId: classData.id,
            courseId: classData.courseId,
            courseName: classData.courseName,
            classCode: classData.classCode,
            type: 'Course Fee',
            amount: courseInfo.price,
            dateGenerated,
        });
    }

    // Create payable for PSIRA fee
    if (currentPsiraPrice?.price && currentPsiraPrice.price > 0) {
        const psiraPayableRef = doc(payablesRef);
        batch.set(psiraPayableRef, {
            studentId: student.id,
            studentName: student.name,
            studentNumber: student.studentNumber,
            classId: classData.id,
            courseId: classData.courseId,
            courseName: classData.courseName,
            classCode: classData.classCode,
            type: 'PSIRA Fee',
            amount: currentPsiraPrice.price,
            dateGenerated,
        });
    }
}

export async function getAccountsPayable(): Promise<Payable[]> {
    try {
        const payablesRef = collection(firestore, 'accountsPayable');
        const q = query(payablesRef, orderBy('dateGenerated', 'desc'));
        const snapshot = await getDocs(q);

        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        })) as Payable[];
    } catch (e) {
        console.error('Error fetching accounts payable:', e);
        return [];
    }
}

export async function deletePayablesForClass(batch: ReturnType<typeof writeBatch>, classId: string, studentId: string): Promise<void> {
    const payablesRef = collection(firestore, 'accountsPayable');
    const q = query(
        payablesRef,
        where('classId', '==', classId),
        where('studentId', '==', studentId)
    );
    const payablesSnapshot = await getDocs(q);
    payablesSnapshot.forEach(doc => batch.delete(doc.ref));
}

export async function deleteAllocation(paymentId: string, allocationId: string): Promise<PaymentActionState> {
    const paymentRef = doc(firestore, 'payments', paymentId);
    try {
        const paymentSnap = await getDoc(paymentRef);
        if (!paymentSnap.exists()) {
            return { error: 'Payment not found.' };
        }
        
        const paymentData = paymentSnap.data() as Payment;
        const updatedCourses = (paymentData.courses || []).filter(c => c.allocationId !== allocationId);

        // If this leaves the payment with no allocations, mark it as unallocated
        const isNowUnallocated = updatedCourses.length === 0;
        
        await updateDoc(paymentRef, {
            courses: updatedCourses,
            allocated: !isNowUnallocated,
            ...(isNowUnallocated && { allocatedAt: null }), // Remove allocatedAt if no allocations remain
        });

        revalidatePath('/admin/dashboard/finance');
        revalidatePath(`/admin/dashboard/finance/allocate/${paymentId}`);
        revalidatePath(`/admin/dashboard/finance/allocate/${paymentId}/view`);

        return { message: 'Allocation successfully deleted.' };
    } catch (e) {
        console.error('Error deleting allocation:', e);
        return { error: 'An unexpected error occurred while deleting the allocation.' };
    }
}

export async function getPayablesForStudent(studentId?: string): Promise<Payable[]> {
    if (!studentId) return [];
    
    try {
        const studentRef = doc(firestore, 'users', studentId);
        const studentSnap = await getDoc(studentRef);
        if (!studentSnap.exists()) {
            console.error(`Student with ID ${studentId} not found.`);
            return [];
        }

        const studentNumber = studentSnap.data().studentNumber;
        if (!studentNumber) {
            console.error(`Student with ID ${studentId} does not have a student number.`);
            return [];
        }

        const payablesRef = collection(firestore, 'accountsPayable');
        const q = query(payablesRef, where('studentNumber', '==', studentNumber), orderBy('dateGenerated', 'desc'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Payable[];
    } catch (e) {
        console.error(`Error fetching payables for student ${studentId}:`, e);
        return [];
    }
}

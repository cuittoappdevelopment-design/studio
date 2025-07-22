

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, query, orderBy, updateDoc, where, runTransaction, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { UserData } from '../actions';
import { getCoursesWithCurrentPrices, type CourseWithPrice } from '../prices/actions';
import { getCourseById } from '../courses/actions';
import { format, parseISO } from 'date-fns';
import { getCurrentPsiraReportPrice } from '../psira-prices/actions';

// --- Types ---
export type AllocatedCourse = {
    allocationId: string;
    courseId: string; // Will be 'PSIRA_REPORT' for PSIRA fees
    courseName: string;
    coursePrice: number;
    allocatedAmount: number;
    isPsiraFee?: boolean;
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
  paymentMethod: 'Cash' | 'Card' | 'Bank Transfer' | 'Other';
  notes?: string;
  bankReference?: string;
  companyReference?: string;
  createdAt: string;
  allocated: boolean;
  allocatedAt?: string;
  paymentSlipDataUri?: string;
};

// --- Schemas ---
const RecordPaymentSchema = z.object({
  studentId: z.string().min(1, 'Please select a student.'),
  amount: z.coerce.number().positive('Amount must be a positive number.'),
  paymentDate: z.string().min(1, 'Payment date is required.'),
  paymentMethod: z.enum(['Cash', 'Card', 'Bank Transfer', 'Other'], {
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
  paymentMethod: z.enum(['Cash', 'Card', 'Bank Transfer', 'Other']),
  notes: z.string().optional(),
  bankReference: z.string().min(1, 'Bank reference is required.'),
  companyReference: z.string().min(1, 'Company reference is required.'),
  paymentSlipDataUri: z.string().optional(),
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

            // Handle PSIRA fee if checked and there's a valid price
            const isPsiraIncluded = rawData[`includePsira_${course.id}`] === 'true';
            if (isPsiraIncluded && currentPsiraPrice && remainingPayment > 0.001) {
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

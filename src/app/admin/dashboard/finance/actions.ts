
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, query, orderBy, updateDoc, where, runTransaction, deleteDoc, deleteField } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { UserData } from '../actions';
import { getCoursesWithCurrentPrices } from '../prices/actions';
import { format, parseISO } from 'date-fns';

// --- Types ---
export type AllocatedCourse = {
    allocationId: string;
    courseId: string;
    courseName: string;
    coursePrice: number;
    allocatedAmount: number;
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
});

const UpdatePaymentSchema = z.object({
  amount: z.coerce.number().positive('Amount must be a positive number.'),
  paymentDate: z.string().min(1, 'Payment date is required.'),
  paymentMethod: z.enum(['Cash', 'Card', 'Bank Transfer', 'Other']),
  notes: z.string().optional(),
  bankReference: z.string().min(1, 'Bank reference is required.'),
  companyReference: z.string().min(1, 'Company reference is required.'),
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
  
  const { studentId, amount, paymentDate, paymentMethod, notes, bankReference, companyReference } = validatedFields.data;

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
    const rawData = Object.fromEntries(formData.getAll('courseIds[]').map(id => [`courseIds[${id}]`, id]));
    const courseIds = Object.values(rawData);
    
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
        
        const paymentAmount = paymentSnap.data().amount;
        
        const coursesWithPrices = await getCoursesWithCurrentPrices();

        const coursesToAllocate = courseIds
            .map(id => coursesWithPrices.find(c => c.id === id && c.price !== undefined))
            .filter((c): c is (typeof coursesWithPrices[0] & { price: number }) => !!c);
        
        if (coursesToAllocate.length !== courseIds.length) {
            return { error: 'One or more selected courses were not found or have no current price.' };
        }

        let remainingPayment = paymentAmount;
        const allocationData: AllocatedCourse[] = [];

        for (const course of coursesToAllocate) {
            if (remainingPayment <= 0) break;

            const coursePrice = course.price!;
            const amountToAllocate = Math.min(coursePrice, remainingPayment);

            const courseCodePart = course.courseCode || course.id.substring(0, 3);
            const allocationId = `ALC${String(paymentSnap.data().paymentNumber || '0').padStart(5, '0')}-${courseCodePart}`.toUpperCase();

            allocationData.push({
                allocationId,
                courseId: course.id,
                courseName: course.name,
                coursePrice: coursePrice,
                allocatedAmount: amountToAllocate,
            });

            remainingPayment -= amountToAllocate;
        }

        await updateDoc(paymentRef, {
            courses: allocationData,
            allocated: true,
            allocatedAt: new Date().toISOString(),
        });

        revalidatePath('/admin/dashboard/finance');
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

  const { amount: newAmount, ...otherData } = validatedFields.data;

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

    // If payment is allocated and amount has changed, re-calculate allocations
    if (paymentData.allocated && paymentData.amount !== newAmount) {
        let remainingPayment = newAmount;
        const newAllocationData: AllocatedCourse[] = [];

        for (const course of (paymentData.courses || [])) {
            // Even if no more funds, carry over the allocation record with 0 amount
            const coursePrice = course.coursePrice;
            const amountToAllocate = Math.min(coursePrice, remainingPayment > 0 ? remainingPayment : 0);

            newAllocationData.push({
                ...course,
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
        
        if (paymentSnap.data().allocated) {
            return { error: 'Cannot delete a payment that has already been allocated.' };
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

export async function getPaidCourseIdsForStudent(studentId: string, paymentIdToExclude?: string): Promise<Set<string>> {
    const paidCourseIds = new Set<string>();
    if (!studentId) {
        return paidCourseIds;
    }

    try {
        const paymentsRef = collection(firestore, 'payments');
        const q = query(paymentsRef, where('studentId', '==', studentId), where('allocated', '==', true));
        const querySnapshot = await getDocs(q);

        querySnapshot.forEach(doc => {
            if (doc.id === paymentIdToExclude) {
                return; // Skip the payment being edited
            }
            const payment = doc.data() as Payment;
            if (payment.courses && payment.courses.length > 0) {
                payment.courses.forEach(course => {
                    paidCourseIds.add(course.courseId);
                });
            }
        });
    } catch (e) {
        console.error('Error fetching paid courses for student:', e);
    }
    
    return paidCourseIds;
}

export async function deleteAllocation(paymentId: string, allocationId: string): Promise<AllocationState> {
    if (!paymentId || !allocationId) {
        return { error: 'Missing payment or allocation ID.' };
    }

    try {
        const paymentRef = doc(firestore, 'payments', paymentId);
        const paymentSnap = await getDoc(paymentRef);
        
        if (!paymentSnap.exists()) {
            return { error: 'Payment not found.' };
        }

        const paymentData = paymentSnap.data() as Payment;
        const allocations = paymentData.courses || [];
        
        const updatedAllocations = allocations.filter(alloc => alloc.allocationId !== allocationId);

        if (allocations.length === updatedAllocations.length) {
            return { error: 'Allocation not found in this payment.' };
        }
        
        const updateData: any = {
            courses: updatedAllocations
        };

        if (updatedAllocations.length === 0) {
            updateData.allocated = false;
            updateData.allocatedAt = deleteField();
        }

        await updateDoc(paymentRef, updateData);
        
        revalidatePath('/admin/dashboard/finance');
        return { message: 'Allocation removed. The payment may need to be re-allocated.' };

    } catch (e) {
        console.error('Error deleting allocation:', e);
        if (e instanceof Error) {
            if (e.message.includes('permission-denied')) {
                return { error: 'Database permission denied.' };
            }
            return { error: e.message };
        }
        return { error: 'An unexpected error occurred while deleting the allocation.' };
    }
}

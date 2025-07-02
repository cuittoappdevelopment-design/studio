'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, query, orderBy } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { UserData } from '../actions';

// --- Payment Schema and Type ---
const PaymentSchema = z.object({
  studentId: z.string().min(1, 'Please select a student.'),
  courseIds: z.array(z.string()).min(1, { message: 'Please select at least one course.' }),
  amount: z.coerce.number().positive('Amount must be a positive number.'),
  paymentDate: z.string().min(1, 'Payment date is required.'),
  paymentMethod: z.enum(['Cash', 'Card', 'Bank Transfer', 'Other'], {
    required_error: 'Please select a payment method.',
  }),
  notes: z.string().optional(),
  bankReference: z.string().min(1, 'Bank reference is required.'),
  companyReference: z.string().min(1, 'Company reference is required.'),
});

export type Payment = {
  id: string;
  studentId: string;
  studentName: string;
  studentNumber?: string;
  courses: Array<{ courseId: string, courseName: string }>;
  amount: number;
  paymentDate: string;
  paymentMethod: 'Cash' | 'Card' | 'Bank Transfer' | 'Other';
  notes?: string;
  bankReference?: string;
  companyReference?: string;
  createdAt: string;
};

export type PaymentActionState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
};

// --- Server Actions ---

export async function addPayment(prevState: PaymentActionState, formData: FormData): Promise<PaymentActionState> {
  const courseIds = formData.getAll('courseIds').map(String);

  const validatedFields = PaymentSchema.safeParse({
    ...Object.fromEntries(formData.entries()),
    courseIds,
  });
  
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
    
    // Fetch course details
    const courseDetails = await Promise.all(
        courseIds.map(async (courseId) => {
            const courseRef = doc(firestore, 'courses', courseId);
            const courseSnap = await getDoc(courseRef);
            if (courseSnap.exists()) {
                return { courseId, courseName: courseSnap.data().name };
            }
            return null;
        })
    );

    const validCourseDetails = courseDetails.filter(c => c !== null) as Array<{ courseId: string; courseName: string }>;

    if (validCourseDetails.length !== courseIds.length) {
        return { error: 'One or more selected courses were not found.' };
    }


    const paymentData = {
      studentId,
      studentName: studentData.name,
      studentNumber: studentData.studentNumber || 'N/A',
      courses: validCourseDetails,
      amount,
      paymentDate,
      paymentMethod,
      notes: notes || '',
      bankReference,
      companyReference,
      createdAt: new Date().toISOString(),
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

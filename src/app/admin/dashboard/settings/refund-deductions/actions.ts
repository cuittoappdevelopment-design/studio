'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { parseISO } from 'date-fns';
import * as admin from 'firebase-admin';

function initializeAdminApp() {
    if (admin.apps.length === 0) {
        const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (sa) admin.initializeApp({ credential: admin.credential.cert(JSON.parse(sa)) });
    }
    return admin;
}

const RefundDeductionSchema = z.object({
  percentage: z.coerce.number().min(0).max(100),
  minimumAmount: z.coerce.number().min(0),
  validFrom: z.string().min(1),
});

export type RefundDeduction = z.infer<typeof RefundDeductionSchema> & {
    id: string;
    createdAt: string;
};

export type RefundDeductionActionState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    percentage?: string[];
    minimumAmount?: string[];
    validFrom?: string[];
  }
};

export async function addRefundDeduction(prevState: RefundDeductionActionState, formData: FormData): Promise<RefundDeductionActionState> {
    const validatedFields = RefundDeductionSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return { error: 'Invalid data provided.', errors: validatedFields.error.flatten().fieldErrors };
    }
    
    try {
        const admin = initializeAdminApp();
        const db = admin.firestore();

        await db.collection('refundDeductions').add({
            ...validatedFields.data,
            createdAt: new Date().toISOString(),
        });
        
        revalidatePath('/admin/dashboard/settings/refund-deductions');
        return { message: `New Refund Deduction has been successfully added.` };
    } catch (e) {
        console.error('Error adding refund deduction:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function updateRefundDeduction(deductionId: string, prevState: RefundDeductionActionState, formData: FormData): Promise<RefundDeductionActionState> {
    const validatedFields = RefundDeductionSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return { error: 'Invalid data provided.', errors: validatedFields.error.flatten().fieldErrors };
    }

    try {
        const admin = initializeAdminApp();
        const db = admin.firestore();

        await db.collection('refundDeductions').doc(deductionId).update(validatedFields.data);

        revalidatePath(`/admin/dashboard/settings/refund-deductions`);
        revalidatePath(`/admin/dashboard/settings/refund-deductions/edit/${deductionId}`);

        return { message: 'Refund deduction updated successfully.' };
    } catch (e) {
        console.error('Error updating refund deduction:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getRefundDeductions(): Promise<RefundDeduction[]> {
    try {
        const deductionsRef = collection(firestore, 'refundDeductions');
        const deductionsSnapshot = await getDocs(deductionsRef);

        const deductionsList = deductionsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        } as RefundDeduction));

        deductionsList.sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime());
        return deductionsList;
    } catch (e) {
        console.error('Error fetching refund deductions:', e);
        return [];
    }
}

export async function getCurrentRefundDeduction(): Promise<RefundDeduction | null> {
    try {
        const deductions = await getRefundDeductions();
        if (deductions.length === 0) return null;
        const now = new Date();
        const validDeductions = deductions.filter(p => parseISO(p.validFrom) <= now);
        return validDeductions.length > 0 ? validDeductions[0] : null;
    } catch (e) {
        console.error('Error fetching current refund deduction:', e);
        return null;
    }
}

export async function getRefundDeductionById(deductionId: string): Promise<RefundDeduction | null> {
    try {
        const deductionRef = doc(firestore, 'refundDeductions', deductionId);
        const docSnap = await getDoc(deductionRef);
        return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as RefundDeduction : null;
    } catch (e) {
        console.error('Error fetching refund deduction by ID:', e);
        return null;
    }
}

'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { parseISO } from 'date-fns';
import { getAdminDb } from '@/lib/firebase-admin';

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
        const db = await getAdminDb();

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
        const db = await getAdminDb();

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
        const db = await getAdminDb();
        const snapshot = await db.collection('refundDeductions').get();

        const deductionsList = snapshot.docs.map(doc => ({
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
        const db = await getAdminDb();
        const docSnap = await db.collection('refundDeductions').doc(deductionId).get();
        return docSnap.exists ? { id: docSnap.id, ...docSnap.data() } as RefundDeduction : null;
    } catch (e) {
        console.error('Error fetching refund deduction by ID:', e);
        return null;
    }
}

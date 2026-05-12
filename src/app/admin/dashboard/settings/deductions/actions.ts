'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getAdminDb } from '@/lib/firebase-admin';

const DeductionSchema = z.object({
  name: z.string().min(1, 'Deduction name is required.'),
  amount: z.coerce.number().positive('Amount must be a positive number.'),
  validFrom: z.string().min(1, 'Effective date is required.'),
});

export type MasterDeduction = z.infer<typeof DeductionSchema> & {
    id: string;
    createdAt: string;
};

export type DeductionActionState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    name?: string[];
    amount?: string[];
    validFrom?: string[];
  }
};

export async function addDeduction(prevState: DeductionActionState, formData: FormData): Promise<DeductionActionState> {
    const validatedFields = DeductionSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return { error: 'Invalid data provided.', errors: validatedFields.error.flatten().fieldErrors };
    }
    
    const { name, amount, validFrom } = validatedFields.data;

    try {
        const db = await getAdminDb();

        await db.collection('masterDeductions').add({
            name,
            amount,
            validFrom,
            createdAt: new Date().toISOString(),
        });
        
        revalidatePath('/admin/dashboard/settings/deductions');
        return { message: `New deduction "${name}" has been added.` };
    } catch (e) {
        console.error('Error adding deduction:', e);
        return { error: 'An unexpected error occurred while adding deduction.' };
    }
}

export async function updateDeduction(deductionId: string, prevState: DeductionActionState, formData: FormData): Promise<DeductionActionState> {
    const validatedFields = DeductionSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return { error: 'Invalid data provided.', errors: validatedFields.error.flatten().fieldErrors };
    }

    try {
        const db = await getAdminDb();

        await db.collection('masterDeductions').doc(deductionId).update(validatedFields.data);

        revalidatePath(`/admin/dashboard/settings/deductions`);
        revalidatePath(`/admin/dashboard/settings/deductions/edit/${deductionId}`);
        return { message: 'Deduction updated successfully.' };
    } catch (e) {
        console.error('Error updating deduction:', e);
        return { error: 'An unexpected error occurred while updating deduction.' };
    }
}

export async function getDeductions(): Promise<MasterDeduction[]> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('masterDeductions').get();
        const deductionsList = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as MasterDeduction));
        deductionsList.sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime());
        return deductionsList;
    } catch (e) {
        console.error('Error fetching deductions:', e);
        return [];
    }
}

export async function getDeductionById(id: string): Promise<MasterDeduction | null> {
    try {
        const db = await getAdminDb();
        const docSnap = await db.collection('masterDeductions').doc(id).get();
        return docSnap.exists ? { id: docSnap.id, ...docSnap.data() } as MasterDeduction : null;
    } catch (e) {
        console.error('Error fetching deduction by ID:', e);
        return null;
    }
}

export async function deleteDeduction(deductionId: string): Promise<{ error?: string; message?: string }> {
    try {
        const db = await getAdminDb();
        await db.collection('masterDeductions').doc(deductionId).delete();
        revalidatePath('/admin/dashboard/settings/deductions');
        return { message: 'Deduction deleted successfully.' };
    } catch (e) {
        console.error('Error deleting deduction:', e);
        return { error: 'An unexpected error occurred while deleting deduction.' };
    }
}


'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

// --- Schema and Types ---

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


// --- Server Actions ---

export async function addDeduction(prevState: DeductionActionState, formData: FormData): Promise<DeductionActionState> {
    const rawData = {
        name: formData.get('name'),
        amount: formData.get('amount'),
        validFrom: formData.get('validFrom'),
    };
    const validatedFields = DeductionSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            error: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    
    const { name, amount, validFrom } = validatedFields.data;

    try {
        const deductionData = {
            name,
            amount,
            validFrom,
            createdAt: new Date().toISOString(),
        };

        await addDoc(collection(firestore, 'masterDeductions'), deductionData);
        
        revalidatePath('/admin/dashboard/settings/deductions');
        return { message: `New deduction "${name}" for R${amount.toFixed(2)} has been added.` };
    } catch (e) {
        console.error('Error adding deduction:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getDeductions(): Promise<MasterDeduction[]> {
    try {
        const deductionsSnapshot = await getDocs(collection(firestore, 'masterDeductions'));
        const deductionsList = deductionsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        deductionsList.sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime());
        return deductionsList as MasterDeduction[];
    } catch (e) {
        console.error('Error fetching deductions:', e);
        return [];
    }
}

export async function getDeductionById(id: string): Promise<MasterDeduction | null> {
    try {
        const deductionRef = doc(firestore, 'masterDeductions', id);
        const docSnap = await getDoc(deductionRef);
        return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as MasterDeduction : null;
    } catch (e) {
        console.error('Error fetching deduction by ID:', e);
        return null;
    }
}


export async function updateDeduction(deductionId: string, prevState: DeductionActionState, formData: FormData): Promise<DeductionActionState> {
    const validatedFields = DeductionSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            error: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const deductionRef = doc(firestore, 'masterDeductions', deductionId);
        await updateDoc(deductionRef, validatedFields.data);

        revalidatePath(`/admin/dashboard/settings/deductions`);
        revalidatePath(`/admin/dashboard/settings/deductions/edit/${deductionId}`);
        return { message: 'Deduction updated successfully.' };
    } catch (e) {
        console.error('Error updating deduction:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}


export async function deleteDeduction(deductionId: string): Promise<{ error?: string; message?: string }> {
    if (!deductionId) {
        return { error: 'Deduction ID is missing.' };
    }

    try {
        await deleteDoc(doc(firestore, 'masterDeductions', deductionId));
        revalidatePath('/admin/dashboard/settings/deductions');
        return { message: 'Deduction deleted successfully.' };
    } catch (e) {
        console.error('Error deleting deduction:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

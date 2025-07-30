
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { parseISO } from 'date-fns';

const RefundDeductionSchema = z.object({
  percentage: z.coerce.number().min(0, 'Percentage must be 0 or greater.').max(100, 'Percentage cannot exceed 100.'),
  minimumAmount: z.coerce.number().min(0, 'Minimum amount must be a positive number.'),
  validFrom: z.string().min(1, 'Effective date is required.'),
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
    const rawData = {
        percentage: formData.get('percentage'),
        minimumAmount: formData.get('minimumAmount'),
        validFrom: formData.get('validFrom'),
    };
    const validatedFields = RefundDeductionSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            error: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    
    const { percentage, minimumAmount, validFrom } = validatedFields.data;

    try {
        const deductionData = {
            percentage,
            minimumAmount,
            validFrom,
            createdAt: new Date().toISOString(),
        };

        await addDoc(collection(firestore, 'refundDeductions'), deductionData);
        
        revalidatePath('/admin/dashboard/settings/refund-deductions');
        return { message: `New Refund Deduction of ${percentage}% (min. ${minimumAmount.toFixed(2)}) has been successfully added.` };
    } catch (e) {
        console.error('Error adding refund deduction:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getRefundDeductions(): Promise<RefundDeduction[]> {
    try {
        const deductionsRef = collection(firestore, 'refundDeductions');
        const deductionsSnapshot = await getDocs(deductionsRef);

        const deductionsList = deductionsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
            } as RefundDeduction;
        });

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
        if (deductions.length === 0) {
            return null;
        }

        const now = new Date();
        const validDeductions = deductions.filter(p => parseISO(p.validFrom) <= now);
        
        if (validDeductions.length > 0) {
            return validDeductions[0]; // The list is already sorted by date descending
        }

        return null; // No deduction is currently active
    } catch (e) {
        console.error('Error fetching current refund deduction:', e);
        return null;
    }
}


export async function getRefundDeductionById(deductionId: string): Promise<RefundDeduction | null> {
    try {
        const deductionRef = doc(firestore, 'refundDeductions', deductionId);
        const docSnap = await getDoc(deductionRef);

        if (docSnap.exists()) {
            return {
                id: docSnap.id,
                ...docSnap.data()
            } as RefundDeduction;
        }
        return null;
    } catch (e) {
        console.error('Error fetching refund deduction by ID:', e);
        return null;
    }
}

export async function updateRefundDeduction(deductionId: string, prevState: RefundDeductionActionState, formData: FormData): Promise<RefundDeductionActionState> {
    const validatedFields = RefundDeductionSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            error: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { percentage, minimumAmount, validFrom } = validatedFields.data;

    try {
        const deductionRef = doc(firestore, 'refundDeductions', deductionId);
        await updateDoc(deductionRef, {
            percentage,
            minimumAmount,
            validFrom
        });

        revalidatePath(`/admin/dashboard/settings/refund-deductions`);
        revalidatePath(`/admin/dashboard/settings/refund-deductions/edit/${deductionId}`);

        return { message: 'Refund deduction updated successfully.' };
    } catch (e) {
        console.error('Error updating refund deduction:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

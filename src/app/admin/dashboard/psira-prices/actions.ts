'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getAdminDb } from '@/lib/firebase-admin';

const PsiraReportPriceSchema = z.object({
  price: z.coerce.number().positive('Price must be a positive number.'),
  validFrom: z.string().min(1, 'Effective date is required.'),
});

export type PsiraReportPrice = z.infer<typeof PsiraReportPriceSchema> & {
    id: string;
    createdAt: string;
};

export type PsiraPriceActionState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    price?: string[];
    validFrom?: string[];
  }
};

export async function addPsiraReportPrice(prevState: PsiraPriceActionState, formData: FormData): Promise<PsiraPriceActionState> {
    const validatedFields = PsiraReportPriceSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return { error: 'Invalid data.', errors: validatedFields.error.flatten().fieldErrors };
    }
    
    try {
        const db = await getAdminDb();

        await db.collection('psiraReportPrices').add({
            ...validatedFields.data,
            createdAt: new Date().toISOString(),
        });
        
        revalidatePath('/admin/dashboard/psira-prices');
        return { message: `New price added successfully.` };
    } catch (e) {
        console.error('Error adding PSIRA price:', e);
        return { error: 'An unexpected error occurred while adding PSIRA price.' };
    }
}

export async function updatePsiraReportPrice(priceId: string, prevState: PsiraPriceActionState, formData: FormData): Promise<PsiraPriceActionState> {
    const validatedFields = PsiraReportPriceSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return { error: 'Invalid data.', errors: validatedFields.error.flatten().fieldErrors };
    }

    try {
        const db = await getAdminDb();
        await db.collection('psiraReportPrices').doc(priceId).update(validatedFields.data);

        revalidatePath(`/admin/dashboard/psira-prices`);
        return { message: 'Price updated successfully.' };
    } catch (e) {
        console.error('Error updating PSIRA price:', e);
        return { error: 'An unexpected error occurred while updating PSIRA price.' };
    }
}

export async function getPsiraReportPrices(): Promise<PsiraReportPrice[]> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('psiraReportPrices').get();
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        } as PsiraReportPrice)).sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime());
    } catch (e) {
        console.error("Error fetching PSIRA prices:", e);
        return [];
    }
}

export async function getCurrentPsiraReportPrice(): Promise<PsiraReportPrice | null> {
    const prices = await getPsiraReportPrices();
    if (prices.length === 0) return null;
    const now = new Date();
    const valid = prices.filter(p => new Date(p.validFrom) <= now);
    return valid.length > 0 ? valid[0] : null;
}

export async function getPsiraPriceById(priceId: string): Promise<PsiraReportPrice | null> {
    try {
        const db = await getAdminDb();
        const doc = await db.collection('psiraReportPrices').doc(priceId).get();
        return doc.exists ? { id: doc.id, ...doc.data() } as PsiraReportPrice : null;
    } catch (e) {
        return null;
    }
}

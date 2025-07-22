

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { parseISO } from 'date-fns';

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
    const rawData = {
        price: formData.get('price'),
        validFrom: formData.get('validFrom'),
    };
    const validatedFields = PsiraReportPriceSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            error: 'Invalid price data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    
    const { price, validFrom } = validatedFields.data;

    try {
        const priceData = {
            price,
            validFrom,
            createdAt: new Date().toISOString(),
        };

        await addDoc(collection(firestore, 'psiraReportPrices'), priceData);
        
        revalidatePath('/admin/dashboard/psira-prices');
        return { message: `New PSIRA Report Price has been successfully added.` };
    } catch (e) {
        console.error('Error adding PSIRA report price:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getPsiraReportPrices(): Promise<PsiraReportPrice[]> {
    try {
        const pricesRef = collection(firestore, 'psiraReportPrices');
        const pricesSnapshot = await getDocs(pricesRef);

        const pricesList = pricesSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
            } as PsiraReportPrice;
        });

        pricesList.sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime());

        return pricesList;
    } catch (e) {
        console.error('Error fetching PSIRA report prices:', e);
        return [];
    }
}

export async function getCurrentPsiraReportPrice(): Promise<PsiraReportPrice | null> {
    try {
        const prices = await getPsiraReportPrices();
        if (prices.length === 0) {
            return null;
        }

        const now = new Date();
        const validPrices = prices.filter(p => parseISO(p.validFrom) <= now);
        
        if (validPrices.length > 0) {
            return validPrices[0];
        }

        return null;
    } catch (e) {
        console.error('Error fetching current PSIRA report price:', e);
        return null;
    }
}

export async function getPsiraPriceById(priceId: string): Promise<PsiraReportPrice | null> {
    try {
        const priceRef = doc(firestore, 'psiraReportPrices', priceId);
        const docSnap = await getDoc(priceRef);

        if (docSnap.exists()) {
            return {
                id: docSnap.id,
                ...docSnap.data()
            } as PsiraReportPrice;
        }
        return null;
    } catch (e) {
        console.error('Error fetching PSIRA price by ID:', e);
        return null;
    }
}

export async function updatePsiraReportPrice(priceId: string, prevState: PsiraPriceActionState, formData: FormData): Promise<PsiraPriceActionState> {
    const validatedFields = PsiraReportPriceSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            error: 'Invalid price data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { price, validFrom } = validatedFields.data;

    try {
        const priceRef = doc(firestore, 'psiraReportPrices', priceId);
        await updateDoc(priceRef, {
            price,
            validFrom
        });

        revalidatePath(`/admin/dashboard/psira-prices`);
        revalidatePath(`/admin/dashboard/psira-prices/edit/${priceId}`);

        return { message: 'PSIRA Report Price updated successfully.' };
    } catch (e) {
        console.error('Error updating PSIRA report price:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

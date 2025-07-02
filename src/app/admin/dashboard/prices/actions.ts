'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

const CoursePriceSchema = z.object({
  price: z.coerce.number().positive('Price must be a positive number.'),
  validFrom: z.string().min(1, 'Effective date is required.'),
});

export type CoursePrice = z.infer<typeof CoursePriceSchema> & {
    id: string;
    courseId: string;
    createdAt: string;
};

export type CoursePriceActionState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    price?: string[];
    validFrom?: string[];
  }
};

export async function addCoursePrice(courseId: string, prevState: CoursePriceActionState, formData: FormData): Promise<CoursePriceActionState> {
    const validatedFields = CoursePriceSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            error: 'Invalid price data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    
    const { price, validFrom } = validatedFields.data;

    try {
        const priceData = {
            courseId,
            price,
            validFrom,
            createdAt: new Date().toISOString(),
        };

        await addDoc(collection(firestore, 'coursePrices'), priceData);
        
        revalidatePath(`/admin/dashboard/prices/${courseId}`);
        return { message: `New price has been successfully added.` };
    } catch (e) {
        console.error('Error adding course price:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getPricesForCourse(courseId: string): Promise<CoursePrice[]> {
    try {
        const pricesRef = collection(firestore, 'coursePrices');
        const q = query(pricesRef, where('courseId', '==', courseId));
        const pricesSnapshot = await getDocs(q);

        const pricesList = pricesSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
            } as CoursePrice;
        });

        pricesList.sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime());

        return pricesList;
    } catch (e) {
        console.error('Error fetching prices for course:', e);
        return [];
    }
}

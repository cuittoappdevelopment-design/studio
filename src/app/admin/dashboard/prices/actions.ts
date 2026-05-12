'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { parseISO } from 'date-fns';
import { getCourses, type Course } from '../courses/actions';
import { getAdminDb } from '@/lib/firebase-admin';

const CoursePriceSchema = z.object({
  price: z.coerce.number().positive('Price must be a positive number.'),
  validFrom: z.string().min(1, 'Effective date is required.'),
});

export type CoursePrice = z.infer<typeof CoursePriceSchema> & {
    id: string;
    courseId: string;
    createdAt: string;
};

export type CourseWithPrice = Course & { price?: number; psiraPrice?: number; };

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
        const db = await getAdminDb();

        await db.collection('coursePrices').add({
            courseId,
            price,
            validFrom,
            createdAt: new Date().toISOString(),
        });
        
        revalidatePath(`/admin/dashboard/prices/${courseId}`);
        revalidatePath('/courses', 'layout'); 
        return { message: `New price has been successfully added.` };
    } catch (e) {
        console.error('Error adding course price:', e);
        return { error: 'An unexpected error occurred while adding the price.' };
    }
}

export async function updateCoursePrice(priceId: string, prevState: CoursePriceActionState, formData: FormData): Promise<CoursePriceActionState> {
    const validatedFields = CoursePriceSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            error: 'Invalid price data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { price, validFrom } = validatedFields.data;

    try {
        const db = await getAdminDb();
        
        const priceRef = db.collection('coursePrices').doc(priceId);
        const docSnap = await priceRef.get();
        if (!docSnap.exists) {
            return { error: 'Price record not found.' };
        }
        
        const courseId = docSnap.data()?.courseId;

        await priceRef.update({
            price,
            validFrom
        });

        revalidatePath(`/admin/dashboard/prices/${courseId}`);
        revalidatePath(`/admin/dashboard/prices/edit/${priceId}`);
        revalidatePath('/courses', 'layout');

        return { message: 'Price updated successfully.' };
    } catch (e) {
        console.error('Error updating course price:', e);
        return { error: 'An unexpected error occurred while updating the price.' };
    }
}

export async function getPricesForCourse(courseId: string): Promise<CoursePrice[]> {
    try {
        const db = await getAdminDb();
        const pricesSnapshot = await db.collection('coursePrices').where('courseId', '==', courseId).get();

        const pricesList = pricesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        } as CoursePrice));

        pricesList.sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime());
        return pricesList;
    } catch (e) {
        console.error('Error fetching prices for course:', e);
        return [];
    }
}

export async function getPriceById(priceId: string): Promise<CoursePrice | null> {
    try {
        const db = await getAdminDb();
        const docSnap = await db.collection('coursePrices').doc(priceId).get();
        return docSnap.exists ? { id: docSnap.id, ...docSnap.data() } as CoursePrice : null;
    } catch (e) {
        console.error('Error fetching price by ID:', e);
        return null;
    }
}

export async function getCoursesWithCurrentPrices(): Promise<CourseWithPrice[]> {
    try {
        const db = await getAdminDb();
        const courses = await getCourses();
        const pricesSnapshot = await db.collection('coursePrices').get();

        const pricesByCourseId = new Map<string, CoursePrice[]>();
        pricesSnapshot.docs.forEach(doc => {
            const price = { id: doc.id, ...doc.data() } as CoursePrice;
            const coursePrices = pricesByCourseId.get(price.courseId) || [];
            coursePrices.push(price);
            pricesByCourseId.set(price.courseId, coursePrices);
        });

        const now = new Date();
        return courses.map(course => {
            const coursePrices = pricesByCourseId.get(course.id);
            let currentPrice: number | undefined;

            if (coursePrices) {
                const validPrices = coursePrices.filter(p => parseISO(p.validFrom) <= now);
                if (validPrices.length > 0) {
                    validPrices.sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime());
                    currentPrice = validPrices[0].price;
                }
            }
            return { ...course, price: currentPrice };
        });
    } catch (e) {
        console.error('Error fetching courses with prices:', e);
        return [];
    }
}

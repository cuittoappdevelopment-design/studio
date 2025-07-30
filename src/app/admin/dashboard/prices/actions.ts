

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, where, doc, getDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { parseISO } from 'date-fns';
import { getCourses, type Course } from '../courses/actions';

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

export type CoursePriceUpdateState = {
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
        revalidatePath('/courses', 'layout'); // Revalidate public pages
        return { message: `New price has been successfully added.` };
    } catch (e) {
        console.error('Error adding course price:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

const UpdateCoursePriceSchema = z.object({
  price: z.coerce.number().positive('Price must be a positive number.'),
  validFrom: z.string().min(1, 'Effective date is required.'),
});

export async function updateCoursePrice(priceId: string, prevState: CoursePriceUpdateState, formData: FormData): Promise<CoursePriceUpdateState> {
    const validatedFields = UpdateCoursePriceSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            error: 'Invalid price data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { price, validFrom } = validatedFields.data;

    try {
        const priceRef = doc(firestore, 'coursePrices', priceId);
        const priceSnap = await getDoc(priceRef);
        if (!priceSnap.exists()) {
            return { error: 'Price record not found.' };
        }
        
        await updateDoc(priceRef, {
            price,
            validFrom
        });

        const courseId = priceSnap.data().courseId;
        revalidatePath(`/admin/dashboard/prices/${courseId}`);
        revalidatePath(`/admin/dashboard/prices/edit/${priceId}`);
        revalidatePath('/courses', 'layout'); // Revalidate public pages

        return { message: 'Price updated successfully.' };
    } catch (e) {
        console.error('Error updating course price:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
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

export async function getPriceById(priceId: string): Promise<CoursePrice | null> {
    try {
        const priceRef = doc(firestore, 'coursePrices', priceId);
        const docSnap = await getDoc(priceRef);

        if (docSnap.exists()) {
            return {
                id: docSnap.id,
                ...docSnap.data()
            } as CoursePrice;
        }
        return null;
    } catch (e) {
        console.error('Error fetching price by ID:', e);
        return null;
    }
}


export async function getCoursesWithCurrentPrices(): Promise<CourseWithPrice[]> {
    try {
        const courses = await getCourses();
        const pricesSnapshot = await getDocs(collection(firestore, 'coursePrices'));

        const pricesByCourseId = new Map<string, CoursePrice[]>();
        pricesSnapshot.docs.forEach(doc => {
            const price = { id: doc.id, ...doc.data() } as CoursePrice;
            const coursePrices = pricesByCourseId.get(price.courseId) || [];
            coursePrices.push(price);
            pricesByCourseId.set(price.courseId, coursePrices);
        });

        const coursesWithPrices: CourseWithPrice[] = courses.map(course => {
            const coursePrices = pricesByCourseId.get(course.id);
            let currentPrice: number | undefined;

            if (coursePrices) {
                const now = new Date();
                const validPrices = coursePrices.filter(p => parseISO(p.validFrom) <= now);
                
                if (validPrices.length > 0) {
                    validPrices.sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime());
                    currentPrice = validPrices[0].price;
                }
            }

            return { 
                ...course, 
                price: currentPrice,
            };
        });

        return coursesWithPrices;
    } catch (e) {
        console.error('Error fetching courses with current prices:', e);
        return [];
    }
}

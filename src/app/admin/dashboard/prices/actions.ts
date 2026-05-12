'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, where, doc, getDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { parseISO } from 'date-fns';
import { getCourses, type Course } from '../courses/actions';
import * as admin from 'firebase-admin';

function initializeAdminApp() {
    if (admin.apps.length === 0) {
        const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (!serviceAccountString) {
            console.warn("FIREBASE_SERVICE_ACCOUNT is not set. Admin operations will fail.");
            return admin;
        }

        try {
            const serviceAccount = JSON.parse(serviceAccountString);
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
            });
        } catch (error) {
            console.error('Firebase Admin initialization error:', error);
        }
    }
    return admin;
}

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
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();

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
        return { error: 'An unexpected error occurred.' };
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
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        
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
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getPricesForCourse(courseId: string): Promise<CoursePrice[]> {
    try {
        const pricesRef = collection(firestore, 'coursePrices');
        const q = query(pricesRef, where('courseId', '==', courseId));
        const pricesSnapshot = await getDocs(q);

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
        const priceRef = doc(firestore, 'coursePrices', priceId);
        const docSnap = await getDoc(priceRef);
        return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as CoursePrice : null;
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

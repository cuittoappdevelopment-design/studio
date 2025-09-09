

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, deleteDoc, query, where, writeBatch, serverTimestamp, orderBy, runTransaction } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { logAction } from '@/lib/logger';

// --- Master Rating Criterion ---

const RatingCriterionSchema = z.object({
  name: z.string().min(1, 'Criterion name is required.'),
  description: z.string().optional(),
});

export type MasterRatingCriterion = {
  id: string;
  name: string;
  description: string;
  createdAt: string;
};

export type RatingCriterionActionState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    name?: string[];
    description?: string[];
  }
};

export async function addRatingCriterion(prevState: RatingCriterionActionState, formData: FormData): Promise<RatingCriterionActionState> {
  const validatedFields = RatingCriterionSchema.safeParse({
    name: formData.get('name'),
    description: formData.get('description'),
  });

  if (!validatedFields.success) {
    return {
      error: 'Invalid data provided.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    const existingQuery = query(collection(firestore, 'ratingCriteria'), where('name', '==', validatedFields.data.name));
    const existingSnapshot = await getDocs(existingQuery);
    if (!existingSnapshot.empty) {
        return { error: `A rating criterion named "${validatedFields.data.name}" already exists.` };
    }

    const docRef = await addDoc(collection(firestore, 'ratingCriteria'), {
      ...validatedFields.data,
      createdAt: new Date().toISOString(),
    });

    await logAction({
        action: 'create_rating_criterion',
        user: { id: '', name: 'Admin Action' },
        details: `Created new rating criterion: ${validatedFields.data.name} (ID: ${docRef.id})`,
    });

    revalidatePath('/admin/dashboard/settings/ratings');
    return { message: 'Rating criterion added successfully.' };
  } catch (e: any) {
    console.error("Error adding rating criterion:", e);
    return { error: 'An unexpected error occurred.' };
  }
}

export async function getRatingCriteria(): Promise<MasterRatingCriterion[]> {
    try {
        const q = query(collection(firestore, 'ratingCriteria'), orderBy('name', 'asc'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
            id: doc.id,
            name: doc.data().name,
            description: doc.data().description,
            createdAt: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate().toISOString() : new Date().toISOString(),
        }));
    } catch (e) {
        console.error("Error fetching rating criteria:", e);
        return [];
    }
}

export async function deleteRatingCriterion(id: string): Promise<{ error?: string, message?: string }> {
  try {
    const ratingsQuery = query(collection(firestore, 'appRatings'), where('criterionId', '==', id));
    const ratingsSnapshot = await getDocs(ratingsQuery);
    
    const batch = writeBatch(firestore);
    ratingsSnapshot.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    batch.delete(doc(firestore, 'ratingCriteria', id));
    
    await batch.commit();

    await logAction({
        action: 'delete_rating_criterion',
        user: { id: '', name: 'Admin Action' },
        details: `Deleted rating criterion (ID: ${id}) and its associated ratings.`,
    });

    revalidatePath('/admin/dashboard/settings/ratings');
    revalidatePath('/admin/dashboard/reports/app-ratings');
    return { message: "Criterion and all its ratings deleted successfully." };
  } catch (e: any) {
    console.error("Error deleting rating criterion:", e);
    return { error: 'An unexpected error occurred.' };
  }
}


// --- App Ratings ---

const AppRatingSchema = z.object({
  userId: z.string().min(1),
  criterionId: z.string().min(1),
  rating: z.coerce.number().min(1).max(5),
});

export type AppRating = {
    id: string;
    userId: string;
    criterionId: string;
    rating: number;
    createdAt: string;
}

export type AppRatingState = {
  message?: string | null;
  error?: string | null;
};

export async function saveAppRatings(prevState: AppRatingState, formData: FormData): Promise<AppRatingState> {
    const userId = formData.get('userId') as string;
    if (!userId) {
        return { error: "User not found. Please make sure you are logged in." };
    }

    const ratingsToSave: { criterionId: string; rating: number }[] = [];
    
    for (const [key, value] of formData.entries()) {
        if (key.startsWith('rating-')) {
            const criterionId = key.replace('rating-', '');
            const rating = Number(value);
            if (rating > 0) {
                const validatedFields = AppRatingSchema.safeParse({ userId, criterionId, rating });
                if (validatedFields.success) {
                    ratingsToSave.push(validatedFields.data);
                } else {
                    console.warn("Skipping invalid rating data:", validatedFields.error);
                }
            }
        }
    }
    
    if (ratingsToSave.length === 0) {
        return { error: "No valid ratings were submitted." };
    }

    try {
        const batch = writeBatch(firestore);
        const ratingsRef = collection(firestore, 'appRatings');

        for (const ratingData of ratingsToSave) {
            // Check if a rating from this user for this criterion already exists
            const existingRatingQuery = query(
                ratingsRef, 
                where('userId', '==', userId), 
                where('criterionId', '==', ratingData.criterionId)
            );
            const existingSnapshot = await getDocs(existingRatingQuery);

            if (existingSnapshot.empty) {
                // Create new rating document
                const docRef = doc(ratingsRef);
                batch.set(docRef, { ...ratingData, createdAt: new Date().toISOString() });
            } else {
                // Update existing rating document
                const docRef = existingSnapshot.docs[0].ref;
                batch.update(docRef, { rating: ratingData.rating, updatedAt: new Date().toISOString() });
            }
        }
        
        await batch.commit();

        await logAction({
            action: 'save_app_rating',
            user: { id: userId },
            details: `Saved ${ratingsToSave.length} app rating(s).`,
        });

        revalidatePath('/dashboard/rate-app');
        return { message: "Thank you! Your ratings have been submitted successfully." };
    } catch (e: any) {
        console.error("Error saving app ratings:", e);
        return { error: "An unexpected error occurred while submitting your ratings." };
    }
}

export async function getAppRatingsGroupedByCriterion(): Promise<Record<string, { total: number, count: number }>> {
    const ratingsSnapshot = await getDocs(collection(firestore, 'appRatings'));
    const ratingsByCriterion: Record<string, { total: number, count: number }> = {};
    
    ratingsSnapshot.forEach(doc => {
        const rating = doc.data() as Omit<AppRating, 'id' | 'createdAt'>;
        if (!ratingsByCriterion[rating.criterionId]) {
            ratingsByCriterion[rating.criterionId] = { total: 0, count: 0 };
        }
        ratingsByCriterion[rating.criterionId].total += rating.rating;
        ratingsByCriterion[rating.criterionId].count += 1;
    });

    return ratingsByCriterion;
}

export async function getRatingsForUser(userId: string): Promise<AppRating[]> {
    if (!userId) return [];
    try {
        const q = query(collection(firestore, 'appRatings'), where('userId', '==', userId));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => {
             const data = doc.data();
             return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
             } as AppRating;
        });
    } catch (e) {
        console.error(`Error fetching ratings for user ${userId}:`, e);
        return [];
    }
}

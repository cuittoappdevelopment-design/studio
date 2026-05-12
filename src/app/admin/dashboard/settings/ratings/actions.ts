'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/lib/firebase-admin';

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
  errors?: any;
}

export async function addRatingCriterion(prevState: any, formData: FormData): Promise<RatingCriterionActionState> {
  const validatedFields = RatingCriterionSchema.safeParse({
    name: formData.get('name'),
    description: formData.get('description'),
  });

  if (!validatedFields.success) return { error: 'Invalid data.', errors: validatedFields.error.flatten().fieldErrors };

  try {
    const db = await getAdminDb();
    
    const existing = await db.collection('ratingCriteria').where('name', '==', validatedFields.data.name).get();
    if (!existing.empty) return { error: 'Criterion already exists.' };

    await db.collection('ratingCriteria').add({
      ...validatedFields.data,
      createdAt: new Date().toISOString(),
    });

    revalidatePath('/admin/dashboard/settings/ratings');
    return { message: 'Rating criterion added successfully.' };
  } catch (e: any) {
    console.error('Error adding rating criterion:', e);
    return { error: 'An unexpected error occurred.' };
  }
}

export async function getRatingCriteria(): Promise<MasterRatingCriterion[]> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('ratingCriteria').orderBy('name', 'asc').get();
        return snapshot.docs.map(doc => ({
            id: doc.id,
            name: doc.data().name,
            description: doc.data().description,
            createdAt: doc.data().createdAt,
        }));
    } catch (e) {
        console.error("Error fetching rating criteria:", e);
        return [];
    }
}

export async function deleteRatingCriterion(id: string): Promise<{ message?: string; error?: string }> {
    try {
        const db = await getAdminDb();
        
        // Also delete associated ratings
        const batch = db.batch();
        const ratingsSnap = await db.collection('appRatings').where('criterionId', '==', id).get();
        ratingsSnap.forEach(doc => batch.delete(doc.ref));
        
        batch.delete(db.collection('ratingCriteria').doc(id));
        await batch.commit();

        revalidatePath('/admin/dashboard/settings/ratings');
        return { message: 'Criterion and associated ratings deleted.' };
    } catch (e) {
        console.error('Error deleting rating criterion:', e);
        return { error: 'Failed to delete criterion.' };
    }
}

export async function getAppRatingsGroupedByCriterion(): Promise<Record<string, { total: number, count: number }>> {
    try {
        const db = await getAdminDb();
        const ratingsSnapshot = await db.collection('appRatings').get();
        const ratingsByCriterion: Record<string, { total: number, count: number }> = {};
        
        ratingsSnapshot.forEach(doc => {
            const rating = doc.data();
            if (!ratingsByCriterion[rating.criterionId]) {
                ratingsByCriterion[rating.criterionId] = { total: 0, count: 0 };
            }
            ratingsByCriterion[rating.criterionId].total += rating.rating;
            ratingsByCriterion[rating.criterionId].count += 1;
        });
        return ratingsByCriterion;
    } catch (e) {
        console.error('Error fetching app ratings:', e);
        return {};
    }
}

export async function getRatingsForUser(userId: string): Promise<any[]> {
    if (!userId) return [];
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('appRatings').where('userId', '==', userId).get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e) {
        console.error('Error fetching ratings for user:', e);
        return [];
    }
}

export async function saveAppRatings(prevState: any, formData: FormData) {
    const userId = formData.get('userId') as string;
    if (!userId) return { error: "User not found." };

    try {
        const db = await getAdminDb();
        const batch = db.batch();
        
        for (const [key, value] of formData.entries()) {
            if (key.startsWith('rating-')) {
                const criterionId = key.replace('rating-', '');
                const rating = Number(value);
                if (rating > 0) {
                    const existing = await db.collection('appRatings')
                        .where('userId', '==', userId)
                        .where('criterionId', '==', criterionId)
                        .limit(1)
                        .get();

                    if (existing.empty) {
                        batch.set(db.collection('appRatings').doc(), { userId, criterionId, rating, createdAt: new Date().toISOString() });
                    } else {
                        batch.update(existing.docs[0].ref, { rating, updatedAt: new Date().toISOString() });
                    }
                }
            }
        }
        await batch.commit();
        return { message: "Ratings submitted successfully." };
    } catch (e) {
        console.error('Error saving app ratings:', e);
        return { error: "An unexpected error occurred." };
    }
}


'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, updateDoc, deleteDoc, query, where, writeBatch, serverTimestamp, orderBy } from 'firebase/firestore';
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
      createdAt: serverTimestamp(),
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
            createdAt: doc.data().createdAt?.toDate().toISOString() || new Date().toISOString(),
        }));
    } catch (e) {
        console.error("Error fetching rating criteria:", e);
        return [];
    }
}

export async function deleteRatingCriterion(id: string): Promise<{ error?: string, message?: string }> {
  try {
    // Also delete all ratings associated with this criterion
    const ratingsQuery = query(collection(firestore, 'userRatings'), where('criterionId', '==', id));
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
    return { message: "Criterion and all its ratings deleted successfully." };
  } catch (e: any) {
    console.error("Error deleting rating criterion:", e);
    return { error: 'An unexpected error occurred.' };
  }
}


// --- User Ratings ---

const UserRatingSchema = z.object({
  studentId: z.string().min(1),
  criterionId: z.string().min(1),
  rating: z.coerce.number().min(1).max(5),
  ratedById: z.string().min(1),
  ratedByName: z.string().min(1),
});

export type UserRating = {
    id: string;
    studentId: string;
    criterionId: string;
    rating: number;
    ratedById: string;
    ratedByName: string;
    createdAt: string;
}

export type UserRatingState = {
  message?: string | null;
  error?: string | null;
};

export async function saveUserRatings(prevState: UserRatingState, formData: FormData): Promise<UserRatingState> {
    const studentId = formData.get('studentId') as string;
    const ratedById = formData.get('ratedById') as string;
    const ratedByName = formData.get('ratedByName') as string;

    const ratingsToSave: { criterionId: string; rating: number }[] = [];
    
    for (const [key, value] of formData.entries()) {
        if (key.startsWith('rating-')) {
            const criterionId = key.replace('rating-', '');
            const rating = Number(value);
            if (rating > 0) {
                ratingsToSave.push({ criterionId, rating });
            }
        }
    }
    
    if (ratingsToSave.length === 0) {
        return { error: "No ratings were submitted." };
    }

    try {
        const batch = writeBatch(firestore);
        
        for (const ratingData of ratingsToSave) {
            const validatedFields = UserRatingSchema.safeParse({
                studentId,
                ratedById,
                ratedByName,
                ...ratingData,
            });

            if (!validatedFields.success) {
                console.error(validatedFields.error.flatten());
                throw new Error('Invalid rating data detected.');
            }
            
            const docRef = doc(collection(firestore, 'userRatings'));
            batch.set(docRef, { ...validatedFields.data, createdAt: serverTimestamp() });
        }

        await batch.commit();

        await logAction({
            action: 'save_user_rating',
            user: { id: ratedById, name: ratedByName },
            details: `Saved ${ratingsToSave.length} rating(s) for student ID: ${studentId}`,
        });

        revalidatePath(`/admin/dashboard/students/${studentId}/view`);
        return { message: "Ratings saved successfully." };
    } catch (e: any) {
        console.error("Error saving user ratings:", e);
        return { error: "An unexpected error occurred while saving ratings." };
    }
}


export async function getRatingsForStudent(studentId: string): Promise<UserRating[]> {
    if (!studentId) return [];
    try {
        const q = query(collection(firestore, 'userRatings'), where('studentId', '==', studentId));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => {
             const data = doc.data();
             return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt?.toDate().toISOString() || new Date().toISOString(),
             } as UserRating;
        });
    } catch (e) {
        console.error(`Error fetching ratings for student ${studentId}:`, e);
        return [];
    }
}

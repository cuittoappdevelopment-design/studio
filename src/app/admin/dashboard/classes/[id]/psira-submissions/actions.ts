
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

const SubmissionSchema = z.object({
    submissionNumber: z.string().min(1, "Submission number is required."),
    numberOfStudents: z.coerce.number().min(1, "Number of students must be at least 1."),
    pricePerStudent: z.coerce.number().positive("Price must be a positive number."),
    totalAmount: z.coerce.number().positive("Total amount must be calculated."),
    dateSubmitted: z.string().min(1, "Submission date is required."),
    submittedById: z.string().min(1, 'Submitter ID is missing.'),
    submittedByName: z.string().min(1, 'Submitter name is missing.'),
    classId: z.string(),
    courseId: z.string(),
    courseName: z.string(),
    courseCode: z.string().optional(),
    classCode: z.string(),
});

export type PsiraBatchSubmission = z.infer<typeof SubmissionSchema> & {
    id: string; // Will be the classId
    createdAt: string;
};

export type PsiraSubmissionState = {
  message?: string | null;
  error?: string | null;
  errors?: z.ZodIssue[];
};

export async function savePsiraBatchSubmission(prevState: PsiraSubmissionState, formData: FormData): Promise<PsiraSubmissionState> {
    const rawData = {
        ...Object.fromEntries(formData.entries()),
    };

    const validatedFields = SubmissionSchema.safeParse(rawData);
    if (!validatedFields.success) {
        console.error("Validation errors:", validatedFields.error.issues);
        return {
            error: 'Invalid data entered. Please check your inputs.',
            errors: validatedFields.error.issues,
        };
    }
    
    const submissionData = validatedFields.data;
    const classId = submissionData.classId;
    
    try {
        const submissionRef = doc(firestore, 'psiraSubmissions', classId);

        const newSubmissionDoc: Omit<PsiraBatchSubmission, 'id'> = {
            ...submissionData,
            createdAt: new Date().toISOString(),
        };

        await setDoc(submissionRef, newSubmissionDoc, { merge: true });

        revalidatePath(`/admin/dashboard/classes/${classId}/psira-submissions`);
        revalidatePath('/admin/dashboard/reports/psira-submissions-report');
        return { message: 'PSIRA batch submission saved successfully.' };
    } catch (e) {
        console.error('Error saving PSIRA batch submission:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getSubmissionForClass(classId: string): Promise<PsiraBatchSubmission | null> {
    try {
        const submissionRef = doc(firestore, 'psiraSubmissions', classId);
        const docSnap = await getDoc(submissionRef);

        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() } as PsiraBatchSubmission;
        }

        return null;
    } catch (e) {
        console.error('Error fetching submission:', e);
        return null;
    }
}

export async function getAllSubmissions(): Promise<PsiraBatchSubmission[]> {
    try {
        const submissionsRef = collection(firestore, 'psiraSubmissions');
        const querySnapshot = await getDocs(submissionsRef);
        
        const submissions = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as PsiraBatchSubmission));

        submissions.sort((a, b) => new Date(b.dateSubmitted).getTime() - new Date(a.dateSubmitted).getTime());
        
        return submissions;

    } catch (e) {
        console.error('Error fetching all PSIRA submissions:', e);
        return [];
    }
}

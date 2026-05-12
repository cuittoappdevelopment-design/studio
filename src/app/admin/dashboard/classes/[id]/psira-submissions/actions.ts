'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';

// Helper function to initialize Firebase Admin SDK
function initializeAdminApp() {
    if (admin.apps.length === 0) {
        const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (serviceAccountString) {
            try {
                const serviceAccount = JSON.parse(serviceAccountString);
                admin.initializeApp({
                    credential: admin.credential.cert(serviceAccount),
                });
            } catch (error) {
                console.error('Firebase Admin SDK initialization error:', error);
                admin.initializeApp();
            }
        } else {
            admin.initializeApp();
        }
    }
    return admin;
}

const SubmissionSchema = z.object({
    submissionNumber: z.string().min(1, "Submission number is required."),
    numberOfStudents: z.coerce.number().min(1),
    pricePerStudent: z.coerce.number().positive(),
    totalAmount: z.coerce.number().positive(),
    dateSubmitted: z.string().min(1),
    submittedById: z.string().min(1),
    submittedByName: z.string().min(1),
    classId: z.string(),
    courseId: z.string(),
    courseName: z.string(),
    courseCode: z.string().optional(),
    classCode: z.string(),
});

export type PsiraBatchSubmission = z.infer<typeof SubmissionSchema> & {
    id: string;
    createdAt: string;
};

export type PsiraSubmissionState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
};

export async function savePsiraBatchSubmission(prevState: PsiraSubmissionState, formData: FormData): Promise<PsiraSubmissionState> {
    const rawData = Object.fromEntries(formData.entries());
    const validatedFields = SubmissionSchema.safeParse(rawData);
    if (!validatedFields.success) return { error: 'Invalid data.', errors: validatedFields.error.flatten().fieldErrors };
    
    const submissionData = validatedFields.data;
    const classId = submissionData.classId;
    
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const submissionRef = db.collection('psiraSubmissions').doc(classId);

        const newSubmissionDoc = {
            ...submissionData,
            createdAt: new Date().toISOString(),
        };

        await submissionRef.set(newSubmissionDoc, { merge: true });

        revalidatePath(`/admin/dashboard/classes/${classId}/psira-submissions`);
        revalidatePath('/admin/dashboard/reports/psira-submissions-report');
        return { message: 'PSIRA batch submission saved successfully.' };
    } catch (e) {
        console.error('Error saving PSIRA batch submission:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getSubmissionForClass(classId: string): Promise<PsiraBatchSubmission | null> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const doc = await db.collection('psiraSubmissions').doc(classId).get();
        if (!doc.exists) return null;
        return { id: doc.id, ...doc.data() } as PsiraBatchSubmission;
    } catch (e) {
        console.error('Error fetching submission:', e);
        return null;
    }
}

export async function getAllSubmissions(): Promise<PsiraBatchSubmission[]> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const snapshot = await db.collection('psiraSubmissions').get();
        const submissions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PsiraBatchSubmission));
        submissions.sort((a, b) => new Date(b.dateSubmitted).getTime() - new Date(a.dateSubmitted).getTime());
        return submissions;
    } catch (e) {
        console.error('Error fetching all PSIRA submissions:', e);
        return [];
    }
}
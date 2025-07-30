
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, doc, writeBatch, getDocs, query, where, setDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

const SubmissionSchema = z.object({
    submissionNumber: z.string().min(1, "Submission number is required."),
    amountPaid: z.coerce.number().positive("Amount must be a positive number."),
    datePaid: z.string().min(1, "Date paid is required."),
});

const SubmissionsFormSchema = z.record(z.string(), SubmissionSchema.partial()); // Key is studentId

export type PsiraSubmission = z.infer<typeof SubmissionSchema> & {
    id: string; // Composite key: `${classId}_${studentId}`
    classId: string;
    studentId: string;
    studentName: string;
    studentNumber?: string;
    courseId: string;
    courseName: string;
    courseCode?: string;
    submittedAt: string;
};

export type PsiraSubmissionState = {
  message?: string | null;
  error?: string | null;
  errors?: z.ZodIssue[];
};

export async function savePsiraSubmissions(classId: string, course: { id: string, name: string, courseCode?: string }, students: { id: string, name: string, number?: string }[], prevState: PsiraSubmissionState, formData: FormData): Promise<PsiraSubmissionState> {
    const rawData = Object.fromEntries(formData.entries());
    
    // Reconstruct nested object from form data
    const structuredData: Record<string, Record<string, any>> = {};
    for (const [key, value] of Object.entries(rawData)) {
        const match = key.match(/^submissions\[(.*?)\]\[(.*?)\]$/);
        if (match && value) {
            const [, studentId, field] = match;
            if (!structuredData[studentId]) structuredData[studentId] = {};
            structuredData[studentId][field] = value;
        }
    }

    const validatedFields = SubmissionsFormSchema.safeParse(structuredData);

    if (!validatedFields.success) {
        console.error("Validation errors:", validatedFields.error.issues);
        return {
            error: 'Invalid data entered. Please check your inputs.',
            errors: validatedFields.error.issues,
        };
    }
    
    const submissionsData = validatedFields.data;
    
    try {
        const batch = writeBatch(firestore);
        let hasDataToSave = false;

        for (const [studentId, submission] of Object.entries(submissionsData)) {
            // Only process students who have all fields filled out
            const result = SubmissionSchema.safeParse(submission);
            if (!result.success) {
                // If partial data is submitted for a student, skip them.
                continue; 
            }
            
            const studentInfo = students.find(s => s.id === studentId);
            if (!studentInfo) continue;

            hasDataToSave = true;
            const docId = `${classId}_${studentId}`;
            const submissionRef = doc(firestore, 'psiraSubmissions', docId);

            const submissionDoc: Omit<PsiraSubmission, 'id'> = {
                classId,
                studentId,
                studentName: studentInfo.name,
                studentNumber: studentInfo.number,
                courseId: course.id,
                courseName: course.name,
                courseCode: course.courseCode,
                submissionNumber: result.data.submissionNumber,
                amountPaid: result.data.amountPaid,
                datePaid: result.data.datePaid,
                submittedAt: new Date().toISOString(),
            };

            batch.set(submissionRef, submissionDoc, { merge: true });
        }
        
        if (!hasDataToSave) {
            return { error: 'No complete submission data was provided to save.' };
        }

        await batch.commit();

        revalidatePath(`/admin/dashboard/classes/${classId}/psira-submissions`);
        revalidatePath('/admin/dashboard/reports/psira-submissions-report');
        return { message: 'PSIRA submissions saved successfully.' };
    } catch (e) {
        console.error('Error saving PSIRA submissions:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getSubmissionsForClass(classId: string): Promise<Record<string, PsiraSubmission>> {
    try {
        const submissionsRef = collection(firestore, 'psiraSubmissions');
        const q = query(submissionsRef, where('classId', '==', classId));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return {};
        }

        const submissionsMap: Record<string, PsiraSubmission> = {};
        querySnapshot.forEach(doc => {
            const data = doc.data() as PsiraSubmission;
            submissionsMap[data.studentId] = { id: doc.id, ...data };
        });

        return submissionsMap;
    } catch (e) {
        console.error('Error fetching submissions:', e);
        return {};
    }
}

export async function getAllSubmissions(): Promise<PsiraSubmission[]> {
    try {
        const submissionsRef = collection(firestore, 'psiraSubmissions');
        const querySnapshot = await getDocs(submissionsRef);
        
        const submissions = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as PsiraSubmission));

        submissions.sort((a, b) => new Date(b.datePaid).getTime() - new Date(a.datePaid).getTime());
        
        return submissions;

    } catch (e) {
        console.error('Error fetching all PSIRA submissions:', e);
        return [];
    }
}

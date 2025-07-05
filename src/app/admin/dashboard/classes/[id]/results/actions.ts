'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, doc, writeBatch, getDocs, query, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { Module } from '../../../courses/actions';

const MarkSchema = z.coerce.number().min(0, "Mark cannot be negative.").max(100, "Mark cannot exceed 100.");

const StudentResultsSchema = z.record(z.string(), MarkSchema); // moduleId -> mark

const ResultsSchema = z.record(z.string(), StudentResultsSchema); // studentId -> StudentResultsSchema

export type ResultsSaveState = {
  message?: string | null;
  error?: string | null;
  errors?: z.ZodIssue[];
};

export async function saveResults(classId: string, courseModules: Module[], prevState: ResultsSaveState, formData: FormData): Promise<ResultsSaveState> {
    const rawData = Object.fromEntries(formData.entries());

    // Reconstruct nested object from form data
    const structuredData: Record<string, Record<string, any>> = {};
    for (const [key, value] of Object.entries(rawData)) {
        const match = key.match(/^results\[(.*?)\]\[(.*?)\]$/);
        if (match) {
            const [, studentId, moduleId] = match;
            if (!structuredData[studentId]) {
                structuredData[studentId] = {};
            }
            // Only include non-empty strings to be parsed by Zod
            if (String(value).trim() !== '') {
                structuredData[studentId][moduleId] = value;
            }
        }
    }
    
    const validatedFields = ResultsSchema.safeParse(structuredData);

    if (!validatedFields.success) {
        console.error(validatedFields.error.issues);
        return {
            error: 'Invalid marks entered. Please ensure all marks are numbers between 0 and 100.',
            errors: validatedFields.error.issues,
        };
    }
    
    const resultsData = validatedFields.data;
    
    try {
        const batch = writeBatch(firestore);
        
        for (const [studentId, studentResults] of Object.entries(resultsData)) {
            const resultsDocRef = doc(firestore, 'classResults', `${classId}_${studentId}`);

            const resultsForFirestore: Record<string, any> = {};
            for (const [moduleId, mark] of Object.entries(studentResults)) {
                const moduleDetails = courseModules.find(m => m.id === moduleId);
                if (moduleDetails) {
                    resultsForFirestore[moduleId] = {
                        mark: mark,
                        moduleName: moduleDetails.name,
                    };
                }
            }

            batch.set(resultsDocRef, {
                classId,
                studentId,
                results: resultsForFirestore,
                updatedAt: new Date().toISOString(),
            }, { merge: true });
        }

        await batch.commit();

        revalidatePath(`/admin/dashboard/classes/${classId}/results`);
        return { message: 'Results saved successfully.' };
    } catch (e) {
        console.error('Error saving results:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export type SavedResult = {
    classId: string;
    studentId: string;
    results: {
        [moduleId: string]: {
            mark: number;
            moduleName: string;
        }
    }
}

export async function getResultsForClass(classId: string): Promise<Record<string, SavedResult['results']>> {
    try {
        const resultsRef = collection(firestore, 'classResults');
        const q = query(resultsRef, where('classId', '==', classId));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return {};
        }

        const resultsMap: Record<string, SavedResult['results']> = {};
        querySnapshot.forEach(doc => {
            const data = doc.data() as SavedResult;
            resultsMap[data.studentId] = data.results;
        });

        return resultsMap;
    } catch (e) {
        console.error('Error fetching results:', e);
        return {};
    }
}

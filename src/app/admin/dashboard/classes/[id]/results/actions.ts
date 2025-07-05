'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, doc, writeBatch, getDocs, query, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { Module } from '../../../courses/actions';

const MarkSchema = z.coerce.number().min(0, "Mark cannot be negative.").max(100, "Mark cannot exceed 100.").optional().nullable();

const StudentResultsSchema = z.record(z.string(), MarkSchema); // key is moduleId, 'finalAssessment', or 'practicalAssessment'

const ResultsSchema = z.record(z.string(), StudentResultsSchema); // key is studentId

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
            const [, studentId, field] = match; // field can be moduleId, finalAssessment, etc.
            if (!structuredData[studentId]) {
                structuredData[studentId] = {};
            }
            // Only include non-empty strings to be parsed by Zod
            if (String(value).trim() !== '') {
                structuredData[studentId][field] = value;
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

            const modulesForFirestore: Record<string, any> = {};
            let finalAssessmentMark: number | null | undefined = undefined;
            let practicalAssessmentMark: number | null | undefined = undefined;

            for (const [field, mark] of Object.entries(studentResults)) {
                 if (mark === null || mark === undefined) continue;

                if (field === 'finalAssessment') {
                    finalAssessmentMark = mark;
                } else if (field === 'practicalAssessment') {
                    practicalAssessmentMark = mark;
                } else {
                    const moduleDetails = courseModules.find(m => m.id === field);
                    if (moduleDetails) {
                        modulesForFirestore[field] = {
                            mark: mark,
                            moduleName: moduleDetails.name,
                        };
                    }
                }
            }

            const dataToSet: any = {
                classId,
                studentId,
                modules: modulesForFirestore,
                updatedAt: new Date().toISOString(),
            };

            if (finalAssessmentMark !== undefined) {
                dataToSet.finalAssessment = finalAssessmentMark;
            }
             if (practicalAssessmentMark !== undefined) {
                dataToSet.practicalAssessment = practicalAssessmentMark;
            }

            batch.set(resultsDocRef, dataToSet, { merge: true });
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
    modules: {
        [moduleId: string]: {
            mark: number;
            moduleName: string;
        }
    };
    finalAssessment?: number;
    practicalAssessment?: number;
}

export async function getResultsForClass(classId: string): Promise<Record<string, SavedResult>> {
    try {
        const resultsRef = collection(firestore, 'classResults');
        const q = query(resultsRef, where('classId', '==', classId));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return {};
        }

        const resultsMap: Record<string, SavedResult> = {};
        querySnapshot.forEach(doc => {
            const data = doc.data();
            resultsMap[data.studentId] = {
                modules: data.modules || {},
                finalAssessment: data.finalAssessment,
                practicalAssessment: data.practicalAssessment,
            };
        });

        return resultsMap;
    } catch (e) {
        console.error('Error fetching results:', e);
        return {};
    }
}

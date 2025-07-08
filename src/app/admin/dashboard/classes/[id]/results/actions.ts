
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, doc, writeBatch, getDocs, query, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { Module } from '../../../courses/actions';

const MarkSchema = z.coerce.number().min(60, "Mark must be 60% or higher.").max(100, "Mark cannot exceed 100.").optional().nullable();

const ModuleResultSchema = z.object({
    finalMark: MarkSchema,
    practicalMark: MarkSchema,
});

const StudentResultsSchema = z.record(z.string(), ModuleResultSchema); // key is moduleId

const ResultsSchema = z.record(z.string(), StudentResultsSchema); // key is studentId

export type ResultsSaveState = {
  message?: string | null;
  error?: string | null;
  errors?: z.ZodIssue[];
};

export async function saveResults(classId: string, courseModules: Module[], prevState: ResultsSaveState, formData: FormData): Promise<ResultsSaveState> {
    const rawData = Object.fromEntries(formData.entries());
    const resultSheetImageUri = rawData.resultSheetImageUri as string | undefined;

    // Reconstruct nested object from form data
    const structuredData: Record<string, Record<string, Record<string, any>>> = {};
    for (const [key, value] of Object.entries(rawData)) {
        if (key === 'resultSheetImageUri') continue;
        const match = key.match(/^results\[(.*?)\]\[(.*?)\]\[(.*?)\]$/);
        if (match) {
            const [, studentId, moduleId, markType] = match;
            if (!structuredData[studentId]) {
                structuredData[studentId] = {};
            }
            if (!structuredData[studentId][moduleId]) {
                structuredData[studentId][moduleId] = {};
            }
            // Only include non-empty strings to be parsed by Zod
            if (String(value).trim() !== '') {
                structuredData[studentId][moduleId][markType] = value;
            }
        }
    }
    
    const validatedFields = ResultsSchema.safeParse(structuredData);

    if (!validatedFields.success) {
        console.error(validatedFields.error.issues);
        return {
            error: 'Invalid marks entered. Please ensure all marks are numbers between 60 and 100.',
            errors: validatedFields.error.issues,
        };
    }
    
    const resultsData = validatedFields.data;
    
    try {
        const batch = writeBatch(firestore);
        let hasDataToSave = false; // Flag to check if there is anything to commit
        
        for (const [studentId, studentResults] of Object.entries(resultsData)) {
            const resultsDocRef = doc(firestore, 'classResults', `${classId}_${studentId}`);

            const modulesForFirestore: Record<string, any> = {};

            for (const [moduleId, marks] of Object.entries(studentResults)) {
                 if (marks.finalMark === undefined && marks.practicalMark === undefined) continue;

                const moduleDetails = courseModules.find(m => m.id === moduleId);
                if (moduleDetails) {
                    modulesForFirestore[moduleId] = {
                        finalMark: marks.finalMark,
                        practicalMark: marks.practicalMark,
                        moduleName: moduleDetails.name,
                    };
                }
            }

            // If we have some marks for this student, set the flag and prepare the batch write
            if (Object.keys(modulesForFirestore).length > 0) {
                 hasDataToSave = true;
                 const dataToSet: any = {
                    classId,
                    studentId,
                    modules: modulesForFirestore,
                    updatedAt: new Date().toISOString(),
                };
                
                if (resultSheetImageUri) {
                    dataToSet.resultSheetImageUri = resultSheetImageUri;
                }

                batch.set(resultsDocRef, dataToSet, { merge: true });
            }
        }
        
        // Only commit and show success if there was actually data to save.
        if (!hasDataToSave) {
            return { error: 'No marks were entered. Please enter at least one valid mark to save.' };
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
    updatedAt?: string;
    resultSheetImageUri?: string;
    modules: {
        [moduleId: string]: {
            finalMark?: number;
            practicalMark?: number;
            moduleName: string;
        }
    };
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
                updatedAt: data.updatedAt,
                resultSheetImageUri: data.resultSheetImageUri,
            };
        });

        return resultsMap;
    } catch (e) {
        console.error('Error fetching results:', e);
        return {};
    }
}

export type AllClassResults = Record<string, Record<string, SavedResult>>; // { [classId]: { [studentId]: SavedResult } }

export async function getAllClassResults(): Promise<AllClassResults> {
    try {
        const resultsRef = collection(firestore, 'classResults');
        const querySnapshot = await getDocs(resultsRef);

        if (querySnapshot.empty) {
            return {};
        }

        const allResults: AllClassResults = {};
        querySnapshot.forEach(doc => {
            const data = doc.data();
            const classId = data.classId;
            const studentId = data.studentId;

            if (!allResults[classId]) {
                allResults[classId] = {};
            }

            allResults[classId][studentId] = {
                modules: data.modules || {},
                updatedAt: data.updatedAt,
                resultSheetImageUri: data.resultSheetImageUri,
            };
        });

        return allResults;
    } catch (e) {
        console.error('Error fetching all class results:', e);
        return {};
    }
}

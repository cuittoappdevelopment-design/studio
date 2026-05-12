'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import type { Module } from '../../../courses/actions';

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

const MarkSchema = z.coerce.number().min(0).max(100).optional().nullable();
const ModuleResultSchema = z.object({ finalMark: MarkSchema, practicalMark: MarkSchema });
const StudentResultsSchema = z.record(z.string(), ModuleResultSchema);
const ResultsSchema = z.record(z.string(), StudentResultsSchema);

export type ResultsSaveState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
};

export async function saveResults(classId: string, courseModules: Module[], prevState: ResultsSaveState, formData: FormData): Promise<ResultsSaveState> {
    const rawData = Object.fromEntries(formData.entries());
    const resultSheetImageUri = rawData.resultSheetImageUri as string | undefined;

    const structuredData: Record<string, Record<string, Record<string, any>>> = {};
    for (const [key, value] of Object.entries(rawData)) {
        if (key === 'resultSheetImageUri') continue;
        const match = key.match(/^results\[(.*?)\]\[(.*?)\]\[(.*?)\]$/);
        if (match) {
            const [, studentId, moduleId, markType] = match;
            if (!structuredData[studentId]) structuredData[studentId] = {};
            if (!structuredData[studentId][moduleId]) structuredData[studentId][moduleId] = {};
            if (String(value).trim() !== '') structuredData[studentId][moduleId][markType] = value;
        }
    }
    
    const validatedFields = ResultsSchema.safeParse(structuredData);
    if (!validatedFields.success) return { error: 'Invalid marks entered.', errors: validatedFields.error.flatten().fieldErrors };
    
    const resultsData = validatedFields.data;
    
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const batch = db.batch();
        let hasDataToSave = false;
        
        for (const [studentId, studentResults] of Object.entries(resultsData)) {
            const resultsDocRef = db.collection('classResults').doc(`${classId}_${studentId}`);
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

            if (Object.keys(modulesForFirestore).length > 0) {
                 hasDataToSave = true;
                 const dataToSet: any = { classId, studentId, modules: modulesForFirestore, updatedAt: new Date().toISOString() };
                 if (resultSheetImageUri) dataToSet.resultSheetImageUri = resultSheetImageUri;
                 batch.set(resultsDocRef, dataToSet, { merge: true });
            }
        }
        
        if (!hasDataToSave) return { error: 'No valid marks were entered.' };

        await batch.commit();
        revalidatePath(`/admin/dashboard/classes/${classId}/results`);
        return { message: 'Results saved successfully.' };
    } catch (e) {
        console.error('Error saving results:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export type SavedResult = {
    updatedAt?: string;
    resultSheetImageUri?: string;
    modules: { [moduleId: string]: { finalMark?: number; practicalMark?: number; moduleName: string; } };
}

export async function getResultsForClass(classId: string): Promise<Record<string, SavedResult>> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const snapshot = await db.collection('classResults').where('classId', '==', classId).get();
        const resultsMap: Record<string, SavedResult> = {};
        snapshot.forEach(doc => {
            const data = doc.data();
            resultsMap[data.studentId] = { modules: data.modules || {}, updatedAt: data.updatedAt, resultSheetImageUri: data.resultSheetImageUri };
        });
        return resultsMap;
    } catch (e) {
        console.error('Error fetching results:', e);
        return {};
    }
}

export type AllClassResults = Record<string, Record<string, SavedResult>>;

export async function getAllClassResults(): Promise<AllClassResults> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const snapshot = await db.collection('classResults').get();
        const allResults: AllClassResults = {};
        snapshot.forEach(doc => {
            const data = doc.data();
            const classId = data.classId;
            const studentId = data.studentId;
            if (!allResults[classId]) allResults[classId] = {};
            allResults[classId][studentId] = { modules: data.modules || {}, updatedAt: data.updatedAt, resultSheetImageUri: data.resultSheetImageUri };
        });
        return allResults;
    } catch (e) {
        console.error('Error fetching all results:', e);
        return {};
    }
}
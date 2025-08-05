
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, writeBatch, query, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

const importedUserSchema = z.object({
    firstName: z.string(),
    surname: z.string(),
    email: z.string().email(),
    password: z.string().min(6).optional(),
    identityNumber: z.string().optional(),
    address: z.string().optional(),
    cellNumber: z.string().optional(),
});
const importedUsersArraySchema = z.array(importedUserSchema);

export async function importUsers(data: any[], role: 'student' | 'employee'): Promise<{message?: string; error?: string}> {
    const validation = importedUsersArraySchema.safeParse(data);
    if (!validation.success) {
        console.error("Import validation error:", validation.error.flatten());
        return { error: 'The provided data has an invalid structure. Please check the file and try again.' };
    }

    const usersToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    const usersRef = collection(firestore, 'users');

    for (const [index, user] of usersToImport.entries()) {
        try {
            const name = `${user.firstName} ${user.surname}`;
            const emailQuery = query(usersRef, where('email', '==', user.email));
            const emailSnapshot = await getDocs(emailQuery);
            const existingUserDoc = emailSnapshot.empty ? null : emailSnapshot.docs[0];

            if (existingUserDoc) {
                // Update existing user
                const existingUserData = existingUserDoc.data();
                if (existingUserData.roles && existingUserData.roles.includes(role)) {
                    continue; // Skip if already has this role
                }
                 await writeBatch(firestore).update(existingUserDoc.ref, { roles: [...(existingUserData.roles || []), role], ...user }).commit();
            } else {
                // Create new user
                if (!user.password) {
                    throw new Error(`Password is required for new user at row ${index + 2} (${user.email}).`);
                }
                const baseData = {
                    name,
                    ...user,
                    roles: [role, 'user']
                }

                if (role === 'student') {
                     await addDoc(usersRef, baseData);
                } else {
                     await addDoc(usersRef, baseData);
                }
            }
            successCount++;
        } catch (e: any) {
            errorCount++;
            errors.push(`Row ${index + 2}: ${e.message}`);
        }
    }

    revalidatePath('/admin/dashboard/users');
    revalidatePath('/admin/dashboard/students');

    if (errorCount > 0) {
        return { error: `Import finished with errors. ${successCount} records imported, ${errorCount} failed. Errors: ${errors.slice(0, 3).join(', ')}...`};
    }
    
    return { message: `Successfully imported ${successCount} user records.` };
}

const ResultRowSchema = z.record(z.string(), z.coerce.number().min(60).max(100).optional().nullable());
const importResultsSchema = z.array(ResultRowSchema);

export type ResultsImportState = {
  message?: string | null;
  error?: string | null;
  errors?: z.ZodIssue[];
};

export async function importResults(classId: string, courseModules: { id: string, name: string}[], data: any[]): Promise<ResultsImportState> {
    const validation = importResultsSchema.safeParse(data);
    if (!validation.success) {
        console.error("Result import validation error:", validation.error.flatten());
        return { error: 'The provided data has an invalid structure. Please check the file and try again.' };
    }
    
    const resultsData = validation.data;
    
    try {
        const batch = writeBatch(firestore);
        let hasDataToSave = false;

        for (const row of resultsData) {
            const studentId = row['Student ID'] as string | undefined;
            if (!studentId) continue;

            const resultsDocRef = doc(firestore, 'classResults', `${classId}_${studentId}`);
            
            const modulesForFirestore: Record<string, any> = {};

            for (const module of courseModules) {
                 // The header in Excel might be 'Module Name (T)' or 'Module Name (P)'
                const finalMarkKey = `${module.name} (T)`;
                const practicalMarkKey = `${module.name} (P)`;

                const finalMark = row[finalMarkKey];
                const practicalMark = row[practicalMarkKey];
                
                if (finalMark !== undefined || practicalMark !== undefined) {
                    hasDataToSave = true;
                    modulesForFirestore[module.id] = {
                        moduleName: module.name,
                        finalMark: finalMark ?? null,
                        practicalMark: practicalMark ?? null,
                    };
                }
            }
            
            if (Object.keys(modulesForFirestore).length > 0) {
                batch.set(resultsDocRef, {
                    classId,
                    studentId,
                    modules: modulesForFirestore,
                    updatedAt: new Date().toISOString(),
                }, { merge: true });
            }
        }
        
        if (!hasDataToSave) {
            return { error: 'No valid results were found in the file to import.' };
        }

        await batch.commit();

        revalidatePath(`/admin/dashboard/classes/${classId}/results`);
        return { message: 'Results imported successfully.' };
    } catch (e) {
        console.error('Error importing results:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

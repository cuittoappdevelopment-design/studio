
'use server';

import { z } from 'zod';
import { getAdminApp } from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';

const ImportedOldUserSchema = z.object({
    firstName: z.string().min(1, 'firstName is required.'),
    surname: z.string().min(1, 'surname is required.'),
    email: z.string().email(),
    password: z.string().min(6),
    studentNumber: z.string().min(1, 'studentNumber is required.'),
    identityNumber: z.string().optional(),
    address: z.string().optional(),
    cellNumber: z.string().optional(),
    psiraNumber: z.string().optional(),
    createdAt: z.string().optional(),
});
const ImportedOldUsersArraySchema = z.array(ImportedOldUserSchema);

function generateAuthCode(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

export async function importOldUsers(data: any[]): Promise<{message?: string; error?: string}> {
    const validation = ImportedOldUsersArraySchema.safeParse(data);
    if (!validation.success) {
        const errorMessages = validation.error.issues.map(issue => {
            const rowNumber = Number(issue.path[0]) + 2; 
            return `Invalid data on row ${rowNumber}: The '${issue.path[1]}' field ${issue.message.toLowerCase()}.`;
        });
        const uniqueErrorMessages = [...new Set(errorMessages)];
        return { error: `The provided data has an invalid structure. Please check the file and try again.\n\nDetails:\n- ${uniqueErrorMessages.join('\n- ')}` };
    }

    const usersToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];
    
    const adminApp = getAdminApp();
    const adminAuth = getAuth(adminApp);
    const adminFirestore = getFirestore(adminApp);
    const usersRef = adminFirestore.collection('users');

    for (const [index, user] of usersToImport.entries()) {
        const rowNum = index + 2;
        try {
            const emailQuery = await usersRef.where('email', '==', user.email).get();
            if (!emailQuery.empty) {
                throw new Error(`Email '${user.email}' already exists.`);
            }
            
            let processedStudentNumber = user.studentNumber;
            if (!String(processedStudentNumber).toLowerCase().startsWith('stu')) {
                processedStudentNumber = `stu${processedStudentNumber}`;
            }
            processedStudentNumber = processedStudentNumber.toLowerCase();

            const studentNumberQuery = await usersRef.where('studentNumber', '==', processedStudentNumber).get();
            if (!studentNumberQuery.empty) {
                 throw new Error(`Student number '${processedStudentNumber}' already exists.`);
            }
            
            const authCode = generateAuthCode(12);

            const userRecord = await adminAuth.createUser({
                email: user.email,
                password: user.password,
                emailVerified: true,
                displayName: `${user.firstName} ${user.surname}`,
            });
            
            const userData = {
                name: `${user.firstName} ${user.surname}`,
                firstName: user.firstName,
                surname: user.surname,
                email: user.email,
                studentNumber: processedStudentNumber,
                identityNumber: user.identityNumber || '',
                address: user.address || '',
                cellNumber: user.cellNumber || '',
                psiraNumber: user.psiraNumber || '',
                roles: ['student', 'user'],
                createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
                authUids: [userRecord.uid],
                authCode: authCode, // Add the generated auth code here
            };

            await usersRef.doc(userRecord.uid).set(userData);
            successCount++;

        } catch (e: any) {
            errorCount++;
            const errorMessage = e.code === 'auth/email-already-exists' ? 'Email already in use in Firebase Authentication.' : e.message;
            errors.push(`Row ${rowNum}: ${errorMessage}`);
        }
    }
    
    if (successCount > 0) {
        revalidatePath('/admin/dashboard/users');
        revalidatePath('/admin/dashboard/students');
    }

    if (errorCount > 0) {
        return { error: `Import finished with errors. ${successCount} users created, ${errorCount} failed. Errors: ${errors.slice(0, 5).join(', ')}...`};
    }
    
    return { message: `Successfully created ${successCount} student accounts.` };
}

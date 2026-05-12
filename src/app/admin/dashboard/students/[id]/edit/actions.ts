'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import type { UserData } from '@/app/admin/dashboard/actions';
import { logAction } from '@/lib/logger';
import { getAdminDb } from '@/lib/firebase-admin';

const StudentUpdateSchema = z.object({
  id: z.string(),
  firstName: z.string().min(2, { message: 'First name must be at least 2 characters.' }),
  surname: z.string().min(2, { message: 'Surname must be at least 2 characters.' }),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  identityNumber: z.string().min(1, { message: 'Identity number is required.' }),
  address: z.string().min(1, { message: 'Full address is required.' }),
  cellNumber: z.string().min(1, { message: 'Cell number is required.' }),
  psiraNumber: z.string().optional(),
});

export type StudentUpdateState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    firstName?: string[];
    surname?: string[];
    email?: string[];
    identityNumber?: string[];
    address?: string[];
    cellNumber?: string[];
    psiraNumber?: string[];
  }
};

export async function getStudentById(id: string): Promise<UserData | null> {
    try {
        const db = await getAdminDb();
        const docSnap = await db.collection('users').doc(id).get();

        if (!docSnap.exists) {
            return null;
        }

        const data = docSnap.data()!;
        
        return {
            id: docSnap.id,
            name: data.name,
            firstName: data.firstName,
            surname: data.surname,
            email: data.email,
            roles: data.roles || [],
            studentNumber: data.studentNumber,
            employeeNumber: data.employeeNumber,
            userNumber: data.userNumber,
            identityNumber: data.identityNumber,
            payrollNumber: data.payrollNumber,
            address: data.address,
            cellNumber: data.cellNumber,
            idPhotoDataUri: data.idPhotoDataUri,
            psiraNumber: data.psiraNumber,
            authCode: data.authCode,
            createdAt: data.createdAt,
        } as UserData;
    } catch (e) {
        console.error('Error fetching student by id:', e);
        return null;
    }
}

export async function updateStudent(prevState: StudentUpdateState, formData: FormData): Promise<StudentUpdateState> {
    const validatedFields = StudentUpdateSchema.safeParse(
        Object.fromEntries(formData.entries())
    );

    if (!validatedFields.success) {
        return {
            error: 'Invalid student data. Please check your input and try again.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { id, firstName, surname, email, identityNumber, address, cellNumber, psiraNumber } = validatedFields.data;
    const name = `${firstName} ${surname}`;

    try {
        const db = await getAdminDb();
        const usersRef = db.collection('users');

        // Check for email uniqueness
        const emailSnapshot = await usersRef.where('email', '==', email).limit(1).get();
        if (!emailSnapshot.empty && emailSnapshot.docs[0].id !== id) {
            return { error: 'This email address is already in use by another user.' };
        }

        // Check for identity number uniqueness
        const idSnapshot = await usersRef.where('identityNumber', '==', identityNumber).limit(1).get();
        if (!idSnapshot.empty && idSnapshot.docs[0].id !== id) {
            return { error: 'This identity number is already in use by another user.' };
        }
        
        // Check for PSIRA number uniqueness
        if (psiraNumber && psiraNumber.trim().toLowerCase() !== 'pending') {
            const psiraSnapshot = await usersRef.where('psiraNumber', '==', psiraNumber).limit(1).get();
            if (!psiraSnapshot.empty && psiraSnapshot.docs[0].id !== id) {
                return { error: 'This PSIRA number is already registered to another user.' };
            }
        }

        await usersRef.doc(id).update({
            name,
            firstName,
            surname,
            email,
            identityNumber,
            address,
            cellNumber,
            psiraNumber: psiraNumber || '',
        });

        await logAction({
            action: 'update_user',
            user: { id: '', name: 'Admin Action' },
            details: `Updated student profile for ${name} (${email}).`,
        });

        revalidatePath('/admin/dashboard/users');
        revalidatePath(`/admin/dashboard/students/${id}/edit`);

        return { message: 'Student details updated successfully.' };
    } catch (e) {
        console.error('Error updating student:', e);
        return { error: 'An unexpected error occurred while updating the student.' };
    }
}

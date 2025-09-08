

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { doc, getDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { UserData } from '@/app/admin/dashboard/actions';
import { logAction } from '@/lib/logger';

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
        const userRef = doc(firestore, 'users', id);
        const docSnap = await getDoc(userRef);

        if (!docSnap.exists()) {
            console.warn(`No user found with id: ${id}`);
            return null;
        }

        const data = docSnap.data();
        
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
        const usersRef = collection(firestore, 'users');

        // Check for email uniqueness
        const emailQuery = query(usersRef, where('email', '==', email));
        const emailSnapshot = await getDocs(emailQuery);
        if (!emailSnapshot.empty && emailSnapshot.docs[0].id !== id) {
            return { error: 'This email address is already in use by another user.' };
        }

        // Check for identity number uniqueness
        const idQuery = query(usersRef, where('identityNumber', '==', identityNumber));
        const idSnapshot = await getDocs(idQuery);
        if (!idSnapshot.empty && idSnapshot.docs[0].id !== id) {
            return { error: 'This identity number is already in use by another user.' };
        }
        
        // Check for PSIRA number uniqueness
        if (psiraNumber && psiraNumber.trim().toLowerCase() !== 'pending') {
            const psiraQuery = query(usersRef, where('psiraNumber', '==', psiraNumber));
            const psiraSnapshot = await getDocs(psiraQuery);
            if (!psiraSnapshot.empty && psiraSnapshot.docs[0].id !== id) {
                return { error: 'This PSIRA number is already registered to another user.' };
            }
        }

        const userRef = doc(firestore, 'users', id);
        await updateDoc(userRef, {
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
         if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while updating the student.' };
    }
}

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { UserData } from '@/app/admin/dashboard/actions';

const EmployeeUpdateSchema = z.object({
  id: z.string(),
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  identityNumber: z.string().optional(),
  payrollNumber: z.string().optional(),
  isInstructor: z.boolean(),
});

export type EmployeeUpdateState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    name?: string[];
    email?: string[];
    identityNumber?: string[];
    payrollNumber?: string[];
  }
};

export async function getEmployeeById(id: string): Promise<UserData | null> {
    try {
        const userRef = doc(firestore, 'users', id);
        const docSnap = await getDoc(userRef);

        if (!docSnap.exists() || !docSnap.data().roles?.includes('employee')) {
            console.warn(`No employee found with id: ${id}`);
            return null;
        }

        const data = docSnap.data();
        
        return {
            id: docSnap.id,
            name: data.name,
            email: data.email,
            roles: data.roles || [],
            studentNumber: data.studentNumber,
            employeeNumber: data.employeeNumber,
            userNumber: data.userNumber,
            identityNumber: data.identityNumber,
            payrollNumber: data.payrollNumber,
            isInstructor: data.isInstructor,
        } as UserData;
    } catch (e) {
        console.error('Error fetching employee by id:', e);
        return null;
    }
}

export async function updateEmployee(prevState: EmployeeUpdateState, formData: FormData): Promise<EmployeeUpdateState> {
    const validatedFields = EmployeeUpdateSchema.safeParse({
        ...Object.fromEntries(formData.entries()),
        isInstructor: formData.get('isInstructor') === 'on'
    });

    if (!validatedFields.success) {
        return {
            error: 'Invalid employee data. Please check your input and try again.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { id, name, email, identityNumber, payrollNumber, isInstructor } = validatedFields.data;

    try {
        const userRef = doc(firestore, 'users', id);
        await updateDoc(userRef, {
            name,
            email,
            identityNumber: identityNumber || '',
            payrollNumber: payrollNumber || '',
            isInstructor,
        });

        revalidatePath('/admin/dashboard/users');
        revalidatePath('/admin/dashboard/employees');
        revalidatePath(`/admin/dashboard/employees/${id}/edit`);

        return { message: 'Employee details updated successfully.' };
    } catch (e) {
        console.error('Error updating employee:', e);
         if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while updating the employee.' };
    }
}

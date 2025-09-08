'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { UserData } from '@/app/admin/dashboard/actions';
import { logAction } from '@/lib/logger';

const EmployeeUpdateSchema = z.object({
  id: z.string(),
  firstName: z.string().min(2, { message: 'First name must be at least 2 characters.' }),
  surname: z.string().min(2, { message: 'Surname must be at least 2 characters.' }),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  identityNumber: z.string().optional(),
  payrollNumber: z.string().optional(),
  isInstructor: z.boolean(),
  address: z.string().optional(),
  cellNumber: z.string().optional(),
  psiraNumber: z.string().optional(),
  isManager: z.boolean().optional(),
  isTrainingManager: z.boolean().optional(),
  isClerk: z.boolean().optional(),
  isAdmin: z.boolean().optional(),
  isSupervisor: z.boolean().optional(),
  isAdminClerk: z.boolean().optional(),
});

export type EmployeeUpdateState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    firstName?: string[];
    surname?: string[];
    email?: string[];
    identityNumber?: string[];
    payrollNumber?: string[];
    address?: string[];
    cellNumber?: string[];
    psiraNumber?: string[];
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
            firstName: data.firstName,
            surname: data.surname,
            email: data.email,
            roles: data.roles || [],
            studentNumber: data.studentNumber,
            employeeNumber: data.employeeNumber,
            userNumber: data.userNumber,
            identityNumber: data.identityNumber,
            payrollNumber: data.payrollNumber,
            isInstructor: data.isInstructor,
            address: data.address,
            cellNumber: data.cellNumber,
            psiraNumber: data.psiraNumber,
            isManager: data.isManager,
            isTrainingManager: data.isTrainingManager,
            isClerk: data.isClerk,
            createdAt: data.createdAt,
        } as UserData;
    } catch (e) {
        console.error('Error fetching employee by id:', e);
        return null;
    }
}

export async function updateEmployee(prevState: EmployeeUpdateState, formData: FormData): Promise<EmployeeUpdateState> {
    const validatedFields = EmployeeUpdateSchema.safeParse({
        ...Object.fromEntries(formData.entries()),
        isInstructor: formData.get('isInstructor') === 'on',
        isManager: formData.get('isManager') === 'on',
        isTrainingManager: formData.get('isTrainingManager') === 'on',
        isClerk: formData.get('isClerk') === 'on',
        isAdmin: formData.get('isAdmin') === 'on',
        isSupervisor: formData.get('isSupervisor') === 'on',
        isAdminClerk: formData.get('isAdminClerk') === 'on',
    });

    if (!validatedFields.success) {
        return {
            error: 'Invalid employee data. Please check your input and try again.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { id, firstName, surname, email, identityNumber, payrollNumber, isInstructor, address, cellNumber, psiraNumber, isManager, isTrainingManager, isClerk, isAdmin, isSupervisor, isAdminClerk } = validatedFields.data;
    const name = `${firstName} ${surname}`;

    try {
        const userRef = doc(firestore, 'users', id);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            return { error: 'User not found.' };
        }
        
        const existingRoles: string[] = userSnap.data().roles || [];
        const adminRoles = new Set(['admin', 'supervisor', 'admin_clerk']);
        
        // Filter out existing admin roles to start fresh based on form input
        let newRoles: string[] = existingRoles.filter(role => !adminRoles.has(role));

        if (isAdmin) newRoles.push('admin');
        if (isSupervisor) newRoles.push('supervisor');
        if (isAdminClerk) newRoles.push('admin_clerk');

        // Ensure no duplicates
        newRoles = [...new Set(newRoles)];

        await updateDoc(userRef, {
            name,
            firstName,
            surname,
            email,
            identityNumber: identityNumber || '',
            payrollNumber: payrollNumber || '',
            isInstructor,
            address: address || '',
            cellNumber: cellNumber || '',
            psiraNumber: psiraNumber || '',
            isManager,
            isTrainingManager,
            isClerk,
            roles: newRoles,
        });

        await logAction({
            action: 'update_user',
            user: { id: '', name: 'Admin Action' },
            details: `Updated employee profile for ${name} (${email}).`,
        });

        revalidatePath('/admin/dashboard/users');
        revalidatePath('/admin/dashboard/employees');
        revalidatePath(`/admin/dashboard/employees/${id}/edit`);

        return { message: 'Employee details and roles updated successfully.' };
    } catch (e) {
        console.error('Error updating employee:', e);
         if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while updating the employee.' };
    }
}

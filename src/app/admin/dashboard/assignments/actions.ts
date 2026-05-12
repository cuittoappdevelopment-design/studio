'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/lib/firebase-admin';

const MasterAssignmentSchema = z.object({
  name: z.string().min(1, 'Assignment name is required.'),
  description: z.string().optional(),
  createdAt: z.string().optional(),
});

export type MasterAssignment = z.infer<typeof MasterAssignmentSchema> & {
    id: string;
};

const MasterAssignmentAddSchema = MasterAssignmentSchema.omit({ createdAt: true });

export type AssignmentAddState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    name?: string[];
    description?: string[];
  }
};

export async function addAssignment(prevState: AssignmentAddState, formData: FormData): Promise<AssignmentAddState> {
    const rawData = {
        name: formData.get('name'),
        description: formData.get('description'),
    };

    const validatedFields = MasterAssignmentAddSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            error: 'Invalid assignment data.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const db = await getAdminDb();

        const assignmentData = {
            ...validatedFields.data,
            createdAt: new Date().toISOString(),
        };
        await db.collection('assignments').add(assignmentData);
        revalidatePath('/admin/dashboard/assignments');
        return { message: 'Assignment added successfully.' };
    } catch (e) {
        console.error('Error adding assignment:', e);
        return { error: 'An unexpected error occurred while adding the assignment.' };
    }
}

const MasterAssignmentUpdateSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "Name cannot be empty."),
  description: z.string().optional(),
});

export type AssignmentUpdateState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    name?: string[];
    description?: string[];
  }
};

export async function updateAssignment(prevState: AssignmentUpdateState, formData: FormData): Promise<AssignmentUpdateState> {
    const rawData = {
        id: formData.get('id'),
        name: formData.get('name'),
        description: formData.get('description'),
    };

    const validatedFields = MasterAssignmentUpdateSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            error: 'Invalid assignment data.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { id, name, description } = validatedFields.data;

    try {
        const db = await getAdminDb();

        await db.collection('assignments').doc(id).update({
            name,
            description,
        });

        revalidatePath('/admin/dashboard/assignments');
        revalidatePath(`/admin/dashboard/assignments/${id}/edit`);

        return { message: 'Assignment updated successfully.' };

    } catch (e) {
        console.error('Error updating assignment:', e);
        return { error: 'An unexpected error occurred while updating the assignment.' };
    }
}

export async function getAssignments(): Promise<MasterAssignment[]> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('assignments').get();
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        })) as MasterAssignment[];
    } catch (e) {
        console.error('Error fetching assignments:', e);
        return [];
    }
}

export async function getAssignmentById(id: string): Promise<MasterAssignment | null> {
    try {
        const db = await getAdminDb();
        const doc = await db.collection('assignments').doc(id).get();
        if (doc.exists) {
            return { id: doc.id, ...doc.data() } as MasterAssignment;
        }
        return null;
    } catch (e) {
        console.error('Error fetching assignment by ID:', e);
        return null;
    }
}

export type AssignmentDeleteState = {
    message?: string | null;
    error?: string | null;
};

export async function deleteAssignment(assignmentId: string): Promise<AssignmentDeleteState> {
    if (!assignmentId) {
        return { error: 'Assignment ID is missing.' };
    }

    try {
        const db = await getAdminDb();

        const coursesSnapshot = await db.collection('courses').get();
        let isAssignmentInUse = false;
        for (const courseDoc of coursesSnapshot.docs) {
            const courseData = courseDoc.data();
            const courseAssignments: any[] = courseData.assignments || [];
            if (courseAssignments.some(asn => asn.masterAssignmentId === assignmentId)) {
                isAssignmentInUse = true;
                break;
            }
        }

        if (isAssignmentInUse) {
            return { error: 'This assignment is in use by at least one course and cannot be deleted.' };
        }

        await db.collection('assignments').doc(assignmentId).delete();
        revalidatePath('/admin/dashboard/assignments');
        return { message: 'Assignment deleted successfully.' };
    } catch (e) {
        console.error('Error deleting assignment:', e);
        return { error: 'An unexpected error occurred while deleting the assignment.' };
    }
}

export async function seedAssignments() {
    try {
        const db = await getAdminDb();
        const batch = db.batch();
        const now = new Date().toISOString();

        const assignmentsToSeed = [
            { name: 'Final Assessment', description: 'Comprehensive final evaluation.' },
            { name: 'Practical Assessment', description: 'Hands-on practical skills test.' },
            { name: 'Class Test 1', description: 'First scheduled class test.' },
            { name: 'Class Test 2', description: 'Second scheduled class test.' },
            { name: 'Class Test 3', description: 'Third scheduled class test.' },
        ];

        assignmentsToSeed.forEach(assignmentData => {
            const docRef = db.collection('assignments').doc();
            batch.set(docRef, { ...assignmentData, createdAt: now });
        });

        await batch.commit();
        revalidatePath('/admin/dashboard/assignments');
        return { success: true };
    } catch (e) {
        console.error('Error seeding assignments:', e);
        return { success: false, error: 'Failed to seed assignments.' };
    }
}
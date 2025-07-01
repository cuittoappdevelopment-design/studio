'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, writeBatch, updateDoc, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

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
        const assignmentData = {
            ...validatedFields.data,
            createdAt: new Date().toISOString(),
        };
        await addDoc(collection(firestore, 'assignments'), assignmentData);
        revalidatePath('/admin/dashboard/assignments');
        return { message: 'Assignment added successfully.' };
    } catch (e) {
        console.error('Error adding assignment:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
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
        const assignmentRef = doc(firestore, 'assignments', id);
        await updateDoc(assignmentRef, {
            name,
            description,
        });

        revalidatePath('/admin/dashboard/assignments');
        revalidatePath(`/admin/dashboard/assignments/${id}/edit`);

        return { message: 'Assignment updated successfully.' };

    } catch (e) {
        console.error('Error updating assignment:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while updating the assignment.' };
    }
}


const assignmentsToSeed = [
  { name: 'Final Assessment', description: 'Comprehensive final evaluation.' },
  { name: 'Practical Assessment', description: 'Hands-on practical skills test.' },
  { name: 'Class Test 1', description: 'First scheduled class test.' },
  { name: 'Class Test 2', description: 'Second scheduled class test.' },
  { name: 'Class Test 3', description: 'Third scheduled class test.' },
];

export async function seedAssignments() {
    try {
        const assignmentsRef = collection(firestore, 'assignments');
        const batch = writeBatch(firestore);

        const now = new Date().toISOString();
        assignmentsToSeed.forEach(assignmentData => {
            const docRef = doc(assignmentsRef); // Automatically generate new ID
            batch.set(docRef, { ...assignmentData, createdAt: now });
        });

        await batch.commit();
        console.log('Successfully seeded assignments.');
        revalidatePath('/admin/dashboard/assignments');
        return { success: true };
    } catch (e) {
        console.error('Error seeding assignments:', e);
        return { success: false, error: 'Failed to seed assignments.' };
    }
}

export async function getAssignments(): Promise<MasterAssignment[]> {
    try {
        const assignmentsSnapshot = await getDocs(collection(firestore, 'assignments'));
        if (assignmentsSnapshot.empty) {
            return [];
        }
        const assignmentsList = assignmentsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        return assignmentsList as MasterAssignment[];
    } catch (e) {
        console.error('Error fetching assignments:', e);
        return [];
    }
}

export async function getAssignmentById(id: string): Promise<MasterAssignment | null> {
    try {
        const assignmentRef = doc(firestore, 'assignments', id);
        const docSnap = await getDoc(assignmentRef);

        if (docSnap.exists()) {
            return {
                id: docSnap.id,
                ...docSnap.data()
            } as MasterAssignment;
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
        const assignmentRef = doc(firestore, 'assignments', assignmentId);
        
        const coursesRef = collection(firestore, 'courses');
        const coursesSnapshot = await getDocs(coursesRef);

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

        await deleteDoc(assignmentRef);

        revalidatePath('/admin/dashboard/assignments');
        return { message: 'Assignment deleted successfully.' };

    } catch (e) {
        console.error('Error deleting assignment:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while deleting the assignment.' };
    }
}

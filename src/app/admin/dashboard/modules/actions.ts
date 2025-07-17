

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, writeBatch, updateDoc, deleteDoc, query, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

const MasterModuleSchema = z.object({
  courseCode: z.string(),
  description: z.string(),
  active: z.boolean(),
  createdAt: z.string().optional(),
});

export type MasterModule = z.infer<typeof MasterModuleSchema> & {
    id: string;
};

const MasterModuleAddSchema = z.object({
  courseCode: z.string().min(1, 'Course code is required.'),
  description: z.string().min(1, 'Description is required.'),
  active: z.boolean(),
});

export type ModuleAddState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    courseCode?: string[];
    description?: string[];
    active?: string[];
  }
};

export async function addModule(prevState: ModuleAddState, formData: FormData): Promise<ModuleAddState> {
    const rawData = {
        courseCode: formData.get('courseCode'),
        description: formData.get('description'),
        active: formData.get('active') === 'on',
    };

    const validatedFields = MasterModuleAddSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            error: 'Invalid module data.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const { courseCode, description, active } = validatedFields.data;

        // Check for duplicates before adding
        const modulesRef = collection(firestore, 'modules');
        const q = query(
            modulesRef, 
            where('courseCode', '==', courseCode),
            where('description', '==', description)
        );
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            return { error: 'A module with this description already exists for this course code.' };
        }

        const moduleData = {
            courseCode,
            description,
            active,
            createdAt: new Date().toISOString(),
        };
        await addDoc(collection(firestore, 'modules'), moduleData);
        revalidatePath('/admin/dashboard/modules');
        return { message: 'Module added successfully.' };
    } catch (e) {
        console.error('Error adding module:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while adding the module.' };
    }
}

const MasterModuleUpdateSchema = z.object({
  id: z.string(),
  description: z.string().min(1, "Description cannot be empty."),
  active: z.boolean(),
});

export type ModuleUpdateState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    description?: string[];
    active?: string[];
  }
};

export async function updateModule(prevState: ModuleUpdateState, formData: FormData): Promise<ModuleUpdateState> {
    const rawData = {
        id: formData.get('id'),
        description: formData.get('description'),
        active: formData.get('active') === 'on',
    };

    const validatedFields = MasterModuleUpdateSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            error: 'Invalid module data.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    const { id, description, active } = validatedFields.data;

    try {
        const moduleRef = doc(firestore, 'modules', id);
        await updateDoc(moduleRef, {
            description,
            active,
        });

        revalidatePath('/admin/dashboard/modules');
        revalidatePath(`/admin/dashboard/modules/${id}/edit`);

        return { message: 'Module updated successfully.' };

    } catch (e) {
        console.error('Error updating module:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while updating the module.' };
    }
}


const modulesToSeed = [
  { courseCode: 'E', description: 'Personal Hygiene & General Appearance', active: true },
  { courseCode: 'E', description: 'Basic Occupational Safety', active: true },
  { courseCode: 'E', description: 'Basic Public Relations', active: true },
  { courseCode: 'E', description: 'Role And Function', active: true },
  { courseCode: 'E', description: 'Bombs, Explosives, Devices & Fire-Arms', active: true },
  { courseCode: 'E', description: 'Discipline', active: true },
  { courseCode: 'E', description: 'Basic Self Defence', active: true },
  { courseCode: 'E', description: 'Observation', active: true },
  { courseCode: 'E', description: 'Guarding and Patrolling', active: true },
  { courseCode: 'E', description: 'Use of Fire Extinguisher', active: true },
  { courseCode: 'E', description: 'Basic Radio and Telephone Communications', active: true },
  { courseCode: 'E', description: 'Basic Legal Aspects', active: true },
  { courseCode: 'E', description: 'Industrial Relations', active: true },
  { courseCode: 'D', description: 'Basic Fire Fighting', active: true },
  { courseCode: 'D', description: 'Radio Communication', active: true },
  { courseCode: 'D', description: 'Basic Occupational Safety', active: true },
  { courseCode: 'D', description: 'Public Relations', active: true },
  { courseCode: 'D', description: 'Pocket Books', active: true },
  { courseCode: 'D', description: 'Access Control', active: true },
  { courseCode: 'D', description: 'Searching Procedures & Techniques', active: true },
  { courseCode: 'D', description: 'Legal Aspects II', active: true },
  { courseCode: 'D', description: 'Self Defence & Minimum Force', active: true },
  { courseCode: 'D', description: 'Use of FIRE Extinguisher', active: false },
  { courseCode: 'D', description: 'Basic Radio & Tel. Communication', active: false },
  { courseCode: 'D', description: 'Basic Legal Aspects', active: false },
  { courseCode: 'D', description: 'Industrial Relations', active: false },
  { courseCode: 'C', description: 'Legal Aspects', active: true },
  { courseCode: 'C', description: 'Protection of Information', active: true },
  { courseCode: 'C', description: 'Role in Emergency', active: true },
  { courseCode: 'C', description: 'Self Defence & Minimum Force', active: true },
  { courseCode: 'C', description: 'Bomb Threats', active: true },
  { courseCode: 'C', description: 'The Threat', active: true },
  { courseCode: 'C', description: 'Occupational Safety', active: true },
  { courseCode: 'C', description: 'Fire Prevention & Protection', active: true },
  { courseCode: 'C', description: 'Written Reports', active: true },
  { courseCode: 'B', description: 'Physical Security & Technology', active: true },
  { courseCode: 'B', description: 'Planned Inspections', active: true },
  { courseCode: 'B', description: 'Role In Emergency', active: true },
  { courseCode: 'B', description: 'Statements', active: true },
  { courseCode: 'B', description: 'Communist Explosives & Fire-Arms', active: true },
  { courseCode: 'B', description: 'Orders / Instructions', active: true },
  { courseCode: 'B', description: 'On - The - Job - Training', active: true },
  { courseCode: 'B', description: 'Supervision', active: true },
  { courseCode: 'B', description: 'Group Relations', active: true },
  { courseCode: 'A', description: 'Handling Of Parades', active: true },
  { courseCode: 'A', description: 'Basic Principles of Investigation', active: true },
  { courseCode: 'A', description: 'Action At The Scene Of An Incident', active: true },
  { courseCode: 'A', description: 'Questioning Of Witnesses', active: true },
  { courseCode: 'A', description: 'Principles Of Giving Evidence', active: true },
  { courseCode: 'A', description: 'Courts And Court Procedures', active: true },
  { courseCode: 'A', description: 'Human Behaviour', active: true },
  { courseCode: 'A', description: 'Motivation And Gaining Co-Operation', active: true },
  { courseCode: 'A', description: 'Report Writing', active: true },
  { courseCode: 'A', description: 'Security Registers', active: true },
  { courseCode: 'A', description: 'Interaction', active: true },
  { courseCode: 'AR', description: 'Introduction to Reaction Services', active: true },
  { courseCode: 'AR', description: 'Customer Relations', active: true },
  { courseCode: 'AR', description: 'Emergency Procedures', active: true },
  { courseCode: 'AR', description: 'Communication', active: true },
  { courseCode: 'AR', description: 'Legal Aspects', active: true },
  { courseCode: 'AR', description: 'Crime Scene Procedures & Identify Principles & Categories', active: true },
  { courseCode: 'AR', description: 'Inspection and Challenge Procedure', active: true },
  { courseCode: 'AR', description: 'Handling of Victim', active: true },
  { courseCode: 'AR', description: 'Report writing and Statements', active: true },
  { courseCode: 'AR', description: 'Court Procedures and giving Evidence', active: true },
  { courseCode: 'AR', description: 'Specific Fire-Arm Techniques', active: true },
  { courseCode: 'E_DL', description: 'Personal Hygiene & General Appearance', active: true },
  { courseCode: 'E_DL', description: 'Basic Occupational Safety', active: true },
  { courseCode: 'E_DL', description: 'Basic Public Relations', active: true },
  { courseCode: 'E_DL', description: 'Role And Function', active: true },
  { courseCode: 'E_DL', description: 'Bombs, Explosives, Devices & Fire-Arms', active: true },
  { courseCode: 'E_DL', description: 'Discipline', active: true },
  { courseCode: 'E_DL', description: 'Basic Self Defence', active: true },
  { courseCode: 'E_DL', description: 'Observation', active: true },
  { courseCode: 'E_DL', description: 'Guarding and Patrolling', active: true },
  { courseCode: 'E_DL', description: 'Use of Fire Extinguisher', active: true },
  { courseCode: 'E_DL', description: 'Basic Radio and Telephone Communications', active: true },
  { courseCode: 'E_DL', description: 'Basic Legal Aspects', active: true },
  { courseCode: 'E_DL', description: 'Industrial Relations', active: true },
  { courseCode: 'D_DL', description: 'Basic Fire Fighting', active: true },
  { courseCode: 'D_DL', description: 'Radio Communication', active: true },
  { courseCode: 'D_DL', description: 'Basic Occupational Safety', active: true },
  { courseCode: 'D_DL', description: 'Public Relations', active: true },
  { courseCode: 'D_DL', description: 'Pocket Books', active: true },
  { courseCode: 'D_DL', description: 'Access Control', active: true },
  { courseCode: 'D_DL', description: 'Searching Procedures & Techniques', active: true },
  { courseCode: 'D_DL', description: 'Legal Aspects II', active: true },
  { courseCode: 'D_DL', description: 'Self Defence & Minimum Force', active: true },
  { courseCode: 'D_DL', description: 'Use of FIRE Extinguisher', active: false },
  { courseCode: 'D_DL', description: 'Basic Radio & Tel. Communication', active: false },
  { courseCode: 'D_DL', description: 'Basic Legal Aspects', active: false },
  { courseCode: 'D_DL', description: 'Industrial Relations', active: false },
  { courseCode: 'C_DL', description: 'Legal Aspects', active: true },
  { courseCode: 'C_DL', description: 'Protection of Information', active: true },
  { courseCode: 'C_DL', description: 'Role in Emergency', active: true },
  { courseCode: 'C_DL', description: 'Self Defence & Minimum Force', active: true },
  { courseCode: 'C_DL', description: 'Bomb Threats', active: true },
  { courseCode: 'C_DL', description: 'The Threat', active: true },
  { courseCode: 'C_DL', description: 'Occupational Safety', active: true },
  { courseCode: 'C_DL', description: 'Fire Prevention & Protection', active: true },
  { courseCode: 'C_DL', description: 'Written Reports', active: true },
  { courseCode: 'B_DL', description: 'Physical Security & Technology', active: true },
  { courseCode: 'B_DL', description: 'Planned Inspections', active: true },
  { courseCode: 'B_DL', description: 'Role In Emergency', active: true },
  { courseCode: 'B_DL', description: 'Statements', active: true },
  { courseCode: 'B_DL', description: 'Communist Explosives & Fire-Arms', active: true },
  { courseCode: 'B_DL', description: 'Orders / Instructions', active: true },
  { courseCode: 'B_DL', description: 'On - The - Job - Training', active: true },
  { courseCode: 'B_DL', description: 'Supervision', active: true },
  { courseCode: 'B_DL', description: 'Group Relations', active: true },
  { courseCode: 'A_DL', description: 'Handling Of Parades', active: true },
  { courseCode: 'A_DL', description: 'Basic Principles of Investigation', active: true },
  { courseCode: 'A_DL', description: 'Action At The Scene Of An Incident', active: true },
  { courseCode: 'A_DL', description: 'Questioning Of Witnesses', active: true },
  { courseCode: 'A_DL', description: 'Principles Of Giving Evidence', active: true },
  { courseCode: 'A_DL', description: 'Courts And Court Procedures', active: true },
  { courseCode: 'A_DL', description: 'Human Behaviour', active: true },
  { courseCode: 'A_DL', description: 'Motivation And Gaining Co-Operation', active: true },
  { courseCode: 'A_DL', description: 'Report Writing', active: true },
  { courseCode: 'A_DL', description: 'Security Registers', active: true },
  { courseCode: 'A_DL', description: 'Interaction', active: true },
  { courseCode: 'AR_DL', description: 'Introduction to Reaction Services', active: true },
  { courseCode: 'AR_DL', description: 'Customer Relations', active: true },
  { courseCode: 'AR_DL', description: 'Emergency Procedures', active: true },
  { courseCode: 'AR_DL', description: 'Communication', active: true },
  { courseCode: 'AR_DL', description: 'Legal Aspects', active: true },
  { courseCode: 'AR_DL', description: 'Crime Scene Procedures & Identify Principles & Categories', active: true },
  { courseCode: 'AR_DL', description: 'Inspection and Challenge Procedure', active: true },
  { courseCode: 'AR_DL', description: 'Handling of Victim', active: true },
  { courseCode: 'AR_DL', description: 'Report writing and Statements', active: true },
  { courseCode: 'AR_DL', description: 'Court Procedures and giving Evidence', active: true },
  { courseCode: 'AR_DL', description: 'Specific Fire Arm Techniques', active: true },
];

export async function seedModules() {
    try {
        const modulesRef = collection(firestore, 'modules');
        const batch = writeBatch(firestore);

        const now = new Date().toISOString();
        modulesToSeed.forEach(moduleData => {
            const docRef = doc(modulesRef); // Automatically generate new ID
            batch.set(docRef, { ...moduleData, createdAt: now });
        });

        await batch.commit();
        console.log('Successfully seeded modules.');
        revalidatePath('/admin/dashboard/modules');
        return { success: true };
    } catch (e) {
        console.error('Error seeding modules:', e);
        return { success: false, error: 'Failed to seed modules.' };
    }
}

export async function getModules(): Promise<MasterModule[]> {
    try {
        const modulesSnapshot = await getDocs(collection(firestore, 'modules'));
        if (modulesSnapshot.empty) {
            return [];
        }
        const modulesList = modulesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        return modulesList as MasterModule[];
    } catch (e) {
        console.error('Error fetching modules:', e);
        return [];
    }
}


export async function getActiveModules(): Promise<MasterModule[]> {
    try {
        const allModules = await getModules();
        return allModules.filter(module => module.active);
    } catch (e) {
        console.error('Error fetching active modules:', e);
        return [];
    }
}

export async function getModuleById(id: string): Promise<MasterModule | null> {
    try {
        const moduleRef = doc(firestore, 'modules', id);
        const docSnap = await getDoc(moduleRef);

        if (docSnap.exists()) {
            return {
                id: docSnap.id,
                ...docSnap.data()
            } as MasterModule;
        }
        return null;
    } catch (e) {
        console.error('Error fetching module by ID:', e);
        return null;
    }
}

export type ModuleDeleteState = {
    message?: string | null;
    error?: string | null;
};

export async function deleteModule(moduleId: string): Promise<ModuleDeleteState> {
    if (!moduleId) {
        return { error: 'Module ID is missing.' };
    }

    try {
        const moduleRef = doc(firestore, 'modules', moduleId);
        const moduleSnap = await getDoc(moduleRef);

        if (!moduleSnap.exists()) {
             return { error: 'Module not found.' };
        }

        if (moduleSnap.data().active) {
            return { error: 'This module is active and cannot be deleted. Please set it to inactive first.' };
        }

        const coursesRef = collection(firestore, 'courses');
        const coursesSnapshot = await getDocs(coursesRef);

        let isModuleInUse = false;
        for (const courseDoc of coursesSnapshot.docs) {
            const courseData = courseDoc.data();
            const courseModules: any[] = courseData.modules || [];
            if (courseModules.some(module => module.masterModuleId === moduleId)) {
                isModuleInUse = true;
                break;
            }
        }

        if (isModuleInUse) {
            return { error: 'This module is in use by at least one course and cannot be deleted.' };
        }

        await deleteDoc(moduleRef);

        revalidatePath('/admin/dashboard/modules');
        return { message: 'Module deleted successfully.' };

    } catch (e) {
        console.error('Error deleting module:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while deleting the module.' };
    }
}

export type BulkActionState = {
    message?: string | null;
    error?: string | null;
};

export async function deactivateAllModules(): Promise<BulkActionState> {
    try {
        const modulesRef = collection(firestore, 'modules');
        const querySnapshot = await getDocs(modulesRef);

        if (querySnapshot.empty) {
            return { message: 'No modules to deactivate.' };
        }

        const batch = writeBatch(firestore);
        querySnapshot.forEach(doc => {
            batch.update(doc.ref, { active: false });
        });

        await batch.commit();

        revalidatePath('/admin/dashboard/modules');
        return { message: 'All modules have been deactivated successfully.' };
    } catch (e) {
        console.error('Error deactivating all modules:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while deactivating modules.' };
    }
}

export async function activateAllModules(): Promise<BulkActionState> {
    try {
        const modulesRef = collection(firestore, 'modules');
        const querySnapshot = await getDocs(modulesRef);

        if (querySnapshot.empty) {
            return { message: 'No modules to activate.' };
        }

        const batch = writeBatch(firestore);
        querySnapshot.forEach(doc => {
            batch.update(doc.ref, { active: true });
        });

        await batch.commit();

        revalidatePath('/admin/dashboard/modules');
        return { message: 'All modules have been activated successfully.' };
    } catch (e) {
        console.error('Error activating all modules:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while activating modules.' };
    }
}

async function updateModulesByCourseCode(courseCode: string, active: boolean): Promise<BulkActionState> {
    if (!courseCode) {
        return { error: 'Course code is required.' };
    }

    try {
        const modulesRef = collection(firestore, 'modules');
        const q = query(modulesRef, where('courseCode', '==', courseCode));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return { message: `No modules found for course code '${courseCode}'.` };
        }

        const batch = writeBatch(firestore);
        querySnapshot.forEach(doc => {
            batch.update(doc.ref, { active });
        });

        await batch.commit();

        revalidatePath('/admin/dashboard/modules');
        const action = active ? 'activated' : 'deactivated';
        return { message: `All modules for course code '${courseCode}' have been ${action} successfully.` };
    } catch (e) {
        console.error(`Error updating modules for ${courseCode}:`, e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function activateModulesByCourseCode(courseCode: string): Promise<BulkActionState> {
    return updateModulesByCourseCode(courseCode, true);
}

export async function deactivateModulesByCourseCode(courseCode: string): Promise<BulkActionState> {
    return updateModulesByCourseCode(courseCode, false);
}

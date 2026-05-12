'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/lib/firebase-admin';

const MasterModuleSchema = z.object({
  courseCode: z.string(),
  description: z.string(),
  active: z.boolean(),
  createdAt: z.string().optional(),
});

export type MasterModule = z.infer<typeof MasterAssignmentSchema> & {
    id: string;
};

export type ModuleAddState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
};

export async function addModule(prevState: ModuleAddState, formData: FormData): Promise<ModuleAddState> {
    const rawData = {
        courseCode: formData.get('courseCode'),
        description: formData.get('description'),
        active: formData.get('active') === 'on',
    };

    const validatedFields = MasterModuleSchema.safeParse(rawData);
    if (!validatedFields.success) return { error: 'Invalid data.', errors: validatedFields.error.flatten().fieldErrors };

    try {
        const db = await getAdminDb();
        const { courseCode, description, active } = validatedFields.data;

        const existing = await db.collection('modules')
            .where('courseCode', '==', courseCode)
            .where('description', '==', description)
            .limit(1)
            .get();

        if (!existing.empty) return { error: 'Module already exists.' };

        const moduleData = { courseCode, description, active, createdAt: new Date().toISOString() };
        await db.collection('modules').add(moduleData);
        revalidatePath('/admin/dashboard/modules');
        return { message: 'Module added successfully.' };
    } catch (e) {
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getModules(): Promise<MasterModule[]> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('modules').get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MasterModule));
    } catch (e) {
        console.error('Error fetching modules:', e);
        return [];
    }
}

export async function getActiveModules(): Promise<MasterModule[]> {
    const all = await getModules();
    return all.filter(m => m.active);
}

export async function getModuleById(id: string): Promise<MasterModule | null> {
    try {
        const db = await getAdminDb();
        const doc = await db.collection('modules').doc(id).get();
        if (!doc.exists) return null;
        return { id: doc.id, ...doc.data() } as MasterModule;
    } catch (e) {
        return null;
    }
}

export async function deleteModule(moduleId: string): Promise<{ message?: string; error?: string }> {
    try {
        const db = await getAdminDb();
        const doc = await db.collection('modules').doc(moduleId).get();
        if (!doc.exists) return { error: 'Not found.' };
        if (doc.data()?.active) return { error: 'Deactivate module before deleting.' };
        
        await doc.ref.delete();
        revalidatePath('/admin/dashboard/modules');
        return { message: 'Module deleted successfully.' };
    } catch (e) {
        return { error: 'Failed to delete.' };
    }
}

export async function seedModules() {
    try {
        const db = await getAdminDb();
        const batch = db.batch();
        const now = new Date().toISOString();
        const modulesToSeed = [
            { courseCode: 'E', description: 'Personal Hygiene', active: true },
            { courseCode: 'E', description: 'Occupational Safety', active: true },
            { courseCode: 'D', description: 'Access Control', active: true },
            { courseCode: 'C', description: 'Fire Fighting', active: true },
        ];
        modulesToSeed.forEach(m => {
            const ref = db.collection('modules').doc();
            batch.set(ref, { ...m, createdAt: now });
        });
        await batch.commit();
        revalidatePath('/admin/dashboard/modules');
        return { message: 'Modules seeded.' };
    } catch (e) {
        return { error: 'Seed failed.' };
    }
}
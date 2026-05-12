'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/lib/firebase-admin';
import { availableFeatures } from '@/lib/features';
import { getAvailableActions } from '@/lib/actions';

const PermissionSchema = z.object({
  feature: z.string().min(1),
  admin: z.boolean(),
  supervisor: z.boolean(),
  admin_clerk: z.boolean(),
});

const ActionPermissionSchema = z.object({
    name: z.string(),
    admin: z.boolean(),
    supervisor: z.boolean(),
    admin_clerk: z.boolean(),
});

export type PermissionsData = {
    permissions: Permission[];
    actionPermissions: ActionPermission[];
    updatedAt: string;
};
export type Permission = z.infer<typeof PermissionSchema>;
export type ActionPermission = z.infer<typeof ActionPermissionSchema>;

export async function getPermissions(): Promise<PermissionsData> {
  try {
    const db = await getAdminDb();
    const docSnap = await db.collection('settings').doc('rolesAndPermissions').get();

    if (docSnap.exists) {
      const data = docSnap.data()!;
      const permissions = (data.permissions || []) as Permission[];
      const actionPermissions = (data.actionPermissions || []) as ActionPermission[];
      
      const ts = data.updatedAt;
      const updatedAt = ts instanceof admin.firestore.Timestamp ? ts.toDate().toISOString() : new Date().toISOString();

      return { permissions, actionPermissions, updatedAt };
    }
    
    return {
      permissions: availableFeatures.map(f => ({ ...f.defaultPermissions, feature: f.name })),
      actionPermissions: getAvailableActions().map(a => ({ name: a.name, ...a.defaultPermissions })),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    return { permissions: [], actionPermissions: [], updatedAt: new Date().toISOString() };
  }
}

export async function updatePermissions(prevState: any, formData: FormData) {
  try {
    const db = await getAdminDb();
    const permissions = JSON.parse(formData.get('permissions') as string);
    const actionPermissions = JSON.parse(formData.get('actionPermissions') as string);

    await db.collection('settings').doc('rolesAndPermissions').set({
      permissions, actionPermissions,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    
    revalidatePath('/admin/dashboard', 'layout');
    return { message: 'Updated successfully.' };
  } catch (e) {
    return { error: 'Failed to update.' };
  }
}

export async function clearGeneralUsers() {
    try {
        const db = await getAdminDb();
        const snap = await db.collection('users').get();
        const batch = db.batch();
        let count = 0;
        snap.forEach(doc => {
            const roles = doc.data().roles || [];
            if (roles.length === 1 && roles.includes('user')) {
                batch.delete(doc.ref);
                count++;
            }
        });
        if (count > 0) await batch.commit();
        revalidatePath('/admin/dashboard/users');
        return { message: `Cleared ${count} users.` };
    } catch (e) { return { error: 'Failed.' }; }
}

export async function clearStudents() {
    try {
        const db = await getAdminDb();
        const snap = await db.collection('users').where('roles', 'array-contains', 'student').get();
        const batch = db.batch();
        snap.forEach(doc => {
            const roles = (doc.data().roles || []).filter((r: string) => r !== 'student');
            batch.update(doc.ref, { roles, studentNumber: admin.firestore.FieldValue.delete() });
        });
        await batch.commit();
        revalidatePath('/admin/dashboard/students');
        return { message: 'Students cleared.' };
    } catch (e) { return { error: 'Failed.' }; }
}

export async function clearEmployees() {
    try {
        const db = await getAdminDb();
        const snap = await db.collection('users').where('roles', 'array-contains', 'employee').get();
        const batch = db.batch();
        snap.forEach(doc => {
            const roles = (doc.data().roles || []).filter((r: string) => r !== 'employee');
            batch.update(doc.ref, { roles, employeeNumber: admin.firestore.FieldValue.delete() });
        });
        await batch.commit();
        revalidatePath('/admin/dashboard/employees');
        return { message: 'Employees cleared.' };
    } catch (e) { return { error: 'Failed.' }; }
}

export async function clearClassDetails() {
    try {
        const db = await getAdminDb();
        const snap = await db.collection('classes').get();
        const batch = db.batch();
        snap.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        revalidatePath('/admin/dashboard/classes');
        return { message: 'Classes cleared.' };
    } catch (e) { return { error: 'Failed.' }; }
}

export async function clearCourseDetails() {
    try {
        const db = await getAdminDb();
        const snap = await db.collection('courses').get();
        const batch = db.batch();
        snap.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        revalidatePath('/admin/dashboard/courses');
        return { message: 'Courses cleared.' };
    } catch (e) { return { error: 'Failed.' }; }
}

export async function clearFinanceHistory() {
    try {
        const db = await getAdminDb();
        const cols = ['payments', 'refunds', 'psiraSubmissions', 'accountsPayable'];
        for (const c of cols) {
            const snap = await db.collection(c).get();
            const batch = db.batch();
            snap.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
        }
        revalidatePath('/admin/dashboard/finance');
        return { message: 'Finance cleared.' };
    } catch (e) { return { error: 'Failed.' }; }
}

export async function clearSampleDocs() {
    try {
        const db = await getAdminDb();
        const snap = await db.collection('sampleDocuments').get();
        const batch = db.batch();
        snap.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        return { message: 'Sample docs cleared.' };
    } catch (e) { return { error: 'Failed.' }; }
}

export async function clearCompanyDetails() {
    try {
        const db = await getAdminDb();
        await db.collection('settings').doc('companyDetails').delete();
        revalidatePath('/admin/dashboard/company');
        return { message: 'Company cleared.' };
    } catch (e) { return { error: 'Failed.' }; }
}

export async function clearSystemLogs() {
    try {
        const db = await getAdminDb();
        const snap = await db.collection('logs').get();
        const batch = db.batch();
        snap.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        revalidatePath('/admin/dashboard/logs');
        return { message: 'Logs cleared.' };
    } catch (e) { return { error: 'Failed.' }; }
}

export async function migratePaymentNumbers(prevState: any, formData: FormData) {
    try {
        const db = await getAdminDb();
        const offset = Number(formData.get('migrationNumber'));
        const snap = await db.collection('payments').get();
        const batch = db.batch();
        snap.forEach(doc => {
            const current = doc.data().paymentNumber;
            if (current) batch.update(doc.ref, { paymentNumber: current + offset });
        });
        await batch.commit();
        revalidatePath('/admin/dashboard/finance');
        return { message: 'Migrated successfully.' };
    } catch (e) { return { error: 'Migration failed.' }; }
}

export type LogSetting = { action: string; description: string; enabled: boolean; };

export async function updateLogSettings(prevState: any, formData: FormData) {
    try {
        const db = await getAdminDb();
        const settings = [
            { action: 'create_user', description: 'When a new user is created.', enabled: formData.get('create_user') === 'on' },
            { action: 'update_user_role', description: 'When a role is added to a user.', enabled: formData.get('update_user_role') === 'on' },
            { action: 'delete_user', description: 'When a user is deleted.', enabled: formData.get('delete_user') === 'on' },
            { action: 'clear_data', description: 'When data is cleared.', enabled: formData.get('clear_data') === 'on' },
        ];
        await db.collection('settings').doc('auditLog').set({ settings, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        revalidatePath('/admin/dashboard/settings/logs');
        return { message: 'Logs updated.' };
    } catch (e) { return { error: 'Failed.' }; }
}

export async function getLogSettings(): Promise<LogSetting[]> {
    try {
        const db = await getAdminDb();
        const doc = await db.collection('settings').doc('auditLog').get();
        return doc.exists ? doc.data()?.settings : [];
    } catch (e) { return []; }
}

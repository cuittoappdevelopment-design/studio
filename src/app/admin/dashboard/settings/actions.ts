'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { availableFeatures } from '@/lib/features';
import { getAvailableActions } from '@/lib/actions';
import { getAdminDb } from '@/lib/firebase-admin';

const PermissionSchema = z.object({
  feature: z.string().min(1, 'Feature description cannot be empty.'),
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

const UpdatePermissionsSchema = z.object({
    permissions: z.array(PermissionSchema),
    actionPermissions: z.array(ActionPermissionSchema),
});

export type PermissionsState = {
  message?: string | null;
  error?: string | null;
};

export async function getPermissions(): Promise<PermissionsData> {
  try {
    const db = await getAdminDb();
    const permissionsRef = db.collection('settings').doc('rolesAndPermissions');
    const availableActions = getAvailableActions();
    const docSnap = await permissionsRef.get();

    if (docSnap.exists) {
      const data = docSnap.data()!;
      let updatedAt = new Date().toISOString();
      if (data.updatedAt instanceof admin.firestore.Timestamp) {
        updatedAt = data.updatedAt.toDate().toISOString();
      } else if (typeof data.updatedAt === 'string') {
          updatedAt = data.updatedAt;
      }
      
      const permissions = (data.permissions || []) as Permission[];
      let actionPermissions = (data.actionPermissions || []) as ActionPermission[];

      if (!Array.isArray(actionPermissions)) {
          actionPermissions = [];
      }

      const existingActionNames = new Set(actionPermissions.map(p => p.name));
      const newActions = availableActions.filter(a => !existingActionNames.has(a.name));
      
      if (newActions.length > 0) {
          actionPermissions = [
              ...actionPermissions,
              ...newActions.map(a => ({ name: a.name, ...a.defaultPermissions }))
          ];
      }

      return {
        permissions,
        actionPermissions,
        updatedAt,
      };
    }
    
    const defaultPermissions = availableFeatures.map(feature => ({
        ...feature.defaultPermissions,
        feature: feature.name
    }));

    const defaultActionPermissions = availableActions.map(action => ({
        name: action.name,
        ...action.defaultPermissions
    }));

    return {
      permissions: defaultPermissions,
      actionPermissions: defaultActionPermissions,
      updatedAt: new Date().toISOString(),
    };

  } catch (error) {
    console.error("Error getting permissions:", error);
    return {
      permissions: availableFeatures.map(f => ({ ...f.defaultPermissions, feature: f.name })),
      actionPermissions: getAvailableActions().map(a => ({ name: a.name, ...a.defaultPermissions })),
      updatedAt: new Date().toISOString(),
    };
  }
}

export async function updatePermissions(
  prevState: PermissionsState,
  formData: FormData
): Promise<PermissionsState> {
  const permissionsStr = formData.get('permissions') as string;
  const actionPermissionsStr = formData.get('actionPermissions') as string;

  try {
    const permissions = JSON.parse(permissionsStr);
    const actionPermissions = JSON.parse(actionPermissionsStr);
    
    const validatedData = UpdatePermissionsSchema.safeParse({ permissions, actionPermissions });

    if (!validatedData.success) {
      return { error: 'Invalid data format submitted.' };
    }
    
    const db = await getAdminDb();

    await db.collection('settings').doc('rolesAndPermissions').set({
      permissions: validatedData.data.permissions,
      actionPermissions: validatedData.data.actionPermissions,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/admin/dashboard/settings/roles');
    return { message: 'Roles and permissions updated successfully.' };

  } catch (e) {
    console.error('Error updating permissions:', e);
    return { error: 'An unexpected error occurred while saving permissions.' };
  }
}

export type ActionState = {
    message?: string;
    error?: string;
};

export async function clearGeneralUsers(prevState: ActionState, formData: FormData): Promise<ActionState> {
    try {
        const db = await getAdminDb();
        const usersSnapshot = await db.collection('users').get();
        const batch = db.batch();
        let count = 0;
        usersSnapshot.forEach(doc => {
            const roles = doc.data().roles || [];
            if (roles.length === 1 && roles.includes('user')) {
                batch.delete(doc.ref);
                count++;
            }
        });
        if (count > 0) await batch.commit();
        revalidatePath('/admin/dashboard/users');
        return { message: `Successfully cleared ${count} general users.` };
    } catch (e) {
        return { error: "Failed to clear general users." };
    }
}

export async function clearStudents(prevState: ActionState, formData: FormData): Promise<ActionState> {
     try {
        const db = await getAdminDb();
        const usersSnapshot = await db.collection('users').where('roles', 'array-contains', 'student').get();
        const batch = db.batch();
        usersSnapshot.forEach(doc => {
            const data = doc.data();
            const newRoles = (data.roles || []).filter((r: string) => r !== 'student');
            batch.update(doc.ref, { roles: newRoles, studentNumber: admin.firestore.FieldValue.delete() });
        });
        await batch.commit();
        revalidatePath('/admin/dashboard/students');
        return { message: "Removed student roles from all users." };
    } catch (e) {
        return { error: "Failed to clear students." };
    }
}

export async function clearEmployees(prevState: ActionState, formData: FormData): Promise<ActionState> {
    try {
        const db = await getAdminDb();
        const usersSnapshot = await db.collection('users').where('roles', 'array-contains', 'employee').get();
        const batch = db.batch();
        usersSnapshot.forEach(doc => {
             const data = doc.data();
            const newRoles = (data.roles || []).filter((r: string) => r !== 'employee');
            batch.update(doc.ref, { roles: newRoles, employeeNumber: admin.firestore.FieldValue.delete() });
        });
        await batch.commit();
        revalidatePath('/admin/dashboard/employees');
        return { message: "Removed employee roles from all users." };
    } catch (e) {
        return { error: "Failed to clear employees." };
    }
}

export async function clearClassDetails(prevState: ActionState, formData: FormData): Promise<ActionState> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('classes').get();
        const batch = db.batch();
        snapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        revalidatePath('/admin/dashboard/classes');
        return { message: "All classes deleted." };
    } catch (e) {
        return { error: "Failed to clear classes." };
    }
}

export async function clearCourseDetails(prevState: ActionState, formData: FormData): Promise<ActionState> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('courses').get();
        const batch = db.batch();
        snapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        revalidatePath('/admin/dashboard/courses');
        return { message: "All courses deleted." };
    } catch (e) {
        return { error: "Failed to clear courses." };
    }
}

export async function clearFinanceHistory(prevState: ActionState, formData: FormData): Promise<ActionState> {
    try {
        const db = await getAdminDb();
        const collections = ['payments', 'refunds', 'psiraSubmissions', 'accountsPayable'];
        for (const col of collections) {
            const snap = await db.collection(col).get();
            const batch = db.batch();
            snap.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
        }
        revalidatePath('/admin/dashboard/finance');
        return { message: "Financial history cleared." };
    } catch (e) {
        return { error: "Failed to clear financial history." };
    }
}

export async function clearSampleDocs(prevState: ActionState, formData: FormData): Promise<ActionState> {
    try {
        const db = await getAdminDb();
        const snap = await db.collection('sampleDocuments').get();
        const batch = db.batch();
        snap.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        revalidatePath('/admin/dashboard/reports/sample-documents');
        return { message: "Sample documents cleared." };
    } catch (e) {
        return { error: "Failed to clear sample docs." };
    }
}

export async function clearCompanyDetails(prevState: ActionState, formData: FormData): Promise<ActionState> {
    try {
        const db = await getAdminDb();
        await db.collection('settings').doc('companyDetails').delete();
        revalidatePath('/admin/dashboard/company');
        return { message: "Company details deleted." };
    } catch (e) {
        return { error: "Failed to clear company details." };
    }
}

export async function clearSystemLogs(prevState: ActionState, formData: FormData): Promise<ActionState> {
    try {
        const db = await getAdminDb();
        const snap = await db.collection('logs').get();
        const batch = db.batch();
        snap.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        revalidatePath('/admin/dashboard/logs');
        return { message: "System logs cleared." };
    } catch (e) {
        return { error: "Failed to clear logs." };
    }
}

export async function migratePaymentNumbers(prevState: ActionState, formData: FormData): Promise<ActionState> {
    const num = Number(formData.get('migrationNumber'));
    if (isNaN(num)) return { error: "Invalid number." };
    try {
        const db = await getAdminDb();
        const snap = await db.collection('payments').get();
        const batch = db.batch();
        snap.forEach(doc => {
            const data = doc.data();
            if (data.paymentNumber) {
                batch.update(doc.ref, { paymentNumber: Number(data.paymentNumber) + num });
            }
        });
        await batch.commit();
        revalidatePath('/admin/dashboard/finance');
        return { message: `Migrated payment numbers by adding ${num}.` };
    } catch (e) {
        return { error: "Migration failed." };
    }
}

export type LogSetting = {
    action: string;
    description: string;
    enabled: boolean;
};

export type LogSettingsState = {
    message?: string | null;
    error?: string | null;
};

export async function updateLogSettings(prevState: LogSettingsState, formData: FormData): Promise<LogSettingsState> {
    const rawData = Object.fromEntries(formData.entries());
    
    try {
        const db = await getAdminDb();
        const currentSettings = await getLogSettings();
        const updatedSettings = currentSettings.map(s => ({
            ...s,
            enabled: rawData[s.action] === 'on'
        }));

        await db.collection('settings').doc('auditLog').set({
            settings: updatedSettings,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        revalidatePath('/admin/dashboard/settings/logs');
        return { message: 'Log settings updated successfully.' };
    } catch (e) {
        console.error('Error updating log settings:', e);
        return { error: 'Failed to update log settings.' };
    }
}

export async function getLogSettings(): Promise<LogSetting[]> {
    try {
        const db = await getAdminDb();
        const docSnap = await db.collection('settings').doc('auditLog').get();
        if (docSnap.exists) {
            const data = docSnap.data();
            return data?.settings || defaultLogSettings;
        }
    } catch (e) {
        console.error("Error fetching log settings:", e);
    }
    return defaultLogSettings;
}

const defaultLogSettings: LogSetting[] = [
    { action: 'create_user', description: 'When a new user is created.', enabled: true },
    { action: 'update_user_role', description: 'When a role is added to a user.', enabled: true },
    { action: 'delete_user', description: 'When a user is deleted.', enabled: true },
    { action: 'clear_data', description: 'When data is cleared.', enabled: true },
];
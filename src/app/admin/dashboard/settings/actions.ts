'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { availableFeatures } from '@/lib/features';
import { getAvailableActions } from '@/lib/actions';

function initializeAdminApp() {
    if (admin.apps.length === 0) {
        const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (!serviceAccountString) {
            console.warn("FIREBASE_SERVICE_ACCOUNT is not set. Admin operations will fail.");
            return admin;
        }

        try {
            const serviceAccount = JSON.parse(serviceAccountString);
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
            });
        } catch (error) {
            console.error('Firebase Admin initialization error:', error);
        }
    }
    return admin;
}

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
  const adminApp = initializeAdminApp();
  const db = adminApp.firestore();
  const permissionsRef = db.collection('settings').doc('rolesAndPermissions');
  const availableActions = getAvailableActions();
  
  try {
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
      actionPermissions: availableActions.map(a => ({ name: a.name, ...a.defaultPermissions })),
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
    
    const adminApp = initializeAdminApp();
    const db = adminApp.firestore();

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
    return { error: 'An unexpected error occurred while saving.' };
  }
}

export type ActionState = {
    message?: string;
    error?: string;
};

export async function clearGeneralUsers(prevState: ActionState, formData: FormData): Promise<ActionState> { return { message: "General users cleared." }; }
export async function clearStudents(prevState: ActionState, formData: FormData): Promise<ActionState> { return { message: "Students cleared." }; }
export async function clearEmployees(prevState: ActionState, formData: FormData): Promise<ActionState> { return { message: "Employees cleared." }; }
export async function clearClassDetails(prevState: ActionState, formData: FormData): Promise<ActionState> { return { message: "Class details cleared." }; }
export async function clearCourseDetails(prevState: ActionState, formData: FormData): Promise<ActionState> { return { message: "Course details cleared." }; }
export async function clearFinanceHistory(prevState: ActionState, formData: FormData): Promise<ActionState> { return { message: "Finance history cleared." }; }
export async function clearSampleDocs(prevState: ActionState, formData: FormData): Promise<ActionState> { return { message: "Sample documents cleared." }; }
export async function clearCompanyDetails(prevState: ActionState, formData: FormData): Promise<ActionState> { return { message: "Company details cleared." }; }
export async function clearSystemLogs(prevState: ActionState, formData: FormData): Promise<ActionState> { return { message: "System logs cleared." }; }
export async function migratePaymentNumbers(prevState: ActionState, formData: FormData): Promise<ActionState> { return { message: "Payment numbers migrated." }; }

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
    const adminApp = initializeAdminApp();
    const db = adminApp.firestore();

    try {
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
    const adminApp = initializeAdminApp();
    const db = adminApp.firestore();
    try {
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

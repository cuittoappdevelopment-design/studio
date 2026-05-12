'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { doc, getDoc, setDoc, Timestamp, collection, getDocs, writeBatch, updateDoc, deleteField, deleteDoc, arrayRemove, query, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { logAction } from '@/lib/logger';
import * as admin from 'firebase-admin';
import { availableFeatures } from '@/lib/features';
import { availableActions } from '@/lib/actions';

// Helper function to initialize Firebase Admin SDK - NOT EXPORTED
function initializeAdminApp() {
    if (admin.apps.length === 0) {
        const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (!serviceAccountString) {
            return admin;
        }

        let serviceAccount;
        try {
            serviceAccount = JSON.parse(serviceAccountString);
        } catch (error) {
            console.error('Error parsing FIREBASE_SERVICE_ACCOUNT:', error);
            throw new Error('Invalid FIREBASE_SERVICE_ACCOUNT JSON.');
        }

        try {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
            });
            console.log("Firebase Admin SDK initialized successfully.");
        } catch (error: any) {
            if (error.code !== 'app/duplicate-app') {
                console.error('Firebase Admin SDK initialization error:', error);
                throw error;
            }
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

const PermissionsDataSchema = z.object({
  permissions: z.array(PermissionSchema),
  actionPermissions: z.array(ActionPermissionSchema).optional(),
  updatedAt: z.any(), 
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
  const admin = initializeAdminApp();
  const db = admin.firestore();
  const permissionsRef = db.collection('settings').doc('rolesAndPermissions');
  
  try {
    const docSnap = await permissionsRef.get();

    if (docSnap.exists) {
      const data = docSnap.data()!;
      let updatedAt = new Date().toISOString();
      if (data.updatedAt instanceof admin.firestore.Timestamp) {
        updatedAt = data.updatedAt.toDate().toISOString();
      }
      
      const permissions = (data.permissions || []) as Permission[];
      let actionPermissions = (data.actionPermissions || []) as ActionPermission[];

      // Ensure all available actions are represented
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

    const defaultData = {
      permissions: defaultPermissions,
      actionPermissions: defaultActionPermissions,
      updatedAt: new Date().toISOString(),
    };

    // We don't write here to avoid side effects during read
    return defaultData;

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
    
    const admin = initializeAdminApp();
    const db = admin.firestore();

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

export async function clearGeneralUsers(prevState: any, formData: FormData) { return { message: "Action cleared" }; }
export async function clearStudents(prevState: any, formData: FormData) { return { message: "Action cleared" }; }
export async function clearEmployees(prevState: any, formData: FormData) { return { message: "Action cleared" }; }
export async function clearClassDetails(prevState: any, formData: FormData) { return { message: "Action cleared" }; }
export async function clearCourseDetails(prevState: any, formData: FormData) { return { message: "Action cleared" }; }
export async function clearFinanceHistory(prevState: any, formData: FormData) { return { message: "Action cleared" }; }
export async function clearSampleDocs(prevState: any, formData: FormData) { return { message: "Action cleared" }; }
export async function clearCompanyDetails(prevState: any, formData: FormData) { return { message: "Action cleared" }; }
export async function clearSystemLogs(prevState: any, formData: FormData) { return { message: "Action cleared" }; }
export async function migratePaymentNumbers(prevState: any, formData: FormData) { return { message: "Action cleared" }; }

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
    const admin = initializeAdminApp();
    const db = admin.firestore();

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
    const admin = initializeAdminApp();
    const db = admin.firestore();
    try {
        const docSnap = await db.collection('settings').doc('auditLog').get();
        if (docSnap.exists) {
            return docSnap.data()?.settings || [];
        }
    } catch (e) {
        console.error("Error fetching log settings:", e);
    }
    return [
        { action: 'create_user', description: 'When a new user is created.', enabled: true },
        { action: 'update_user_role', description: 'When a role is added to a user.', enabled: true },
        { action: 'delete_user', description: 'When a user is deleted.', enabled: true },
        { action: 'clear_data', description: 'When data is cleared.', enabled: true },
    ];
}

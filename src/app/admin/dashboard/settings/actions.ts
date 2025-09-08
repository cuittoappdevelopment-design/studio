

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { doc, getDoc, setDoc, Timestamp, collection, getDocs, writeBatch, updateDoc, deleteField, deleteDoc, arrayRemove, query, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { logAction } from '@/lib/logger';
import * as admin from 'firebase-admin';


// Helper function to initialize Firebase Admin SDK - NOT EXPORTED
function initializeAdminApp() {
    if (admin.apps.length === 0) {
        const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (!serviceAccountString) {
            throw new Error(
                'The FIREBASE_SERVICE_ACCOUNT environment variable is not set. ' +
                'Please go to your Firebase project settings, generate a new private key, ' +
                'and set the content of the JSON file as the value for this variable.'
            );
        }

        let serviceAccount;
        try {
            serviceAccount = JSON.parse(serviceAccountString);
        } catch (error) {
            console.error('Error parsing FIREBASE_SERVICE_ACCOUNT:', error);
            throw new Error(
                'The FIREBASE_SERVICE_ACCOUNT environment variable is not a valid JSON string. ' +
                'Please ensure you have copied the entire contents of your service account JSON file.'
            );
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


// --- Default Data ---
const defaultPermissions = [
  {
    feature: 'Dashboard View',
    admin: true,
    supervisor: true,
    admin_clerk: true,
  },
  {
    feature: 'User Management (Add/Edit)',
    admin: true,
    supervisor: true,
    admin_clerk: true,
  },
  {
    feature: 'View All Users List',
    admin: true,
    supervisor: true,
    admin_clerk: true,
  },
  {
    feature: 'Employee Management',
    admin: true,
    supervisor: false,
    admin_clerk: false,
  },
  {
    feature: 'Course Management (Courses, Modules, Assignments)',
    admin: true,
    supervisor: true,
    admin_clerk: false,
  },
  {
    feature: 'Class Management (Scheduling & Enrollment)',
    admin: true,
    supervisor: true,
    admin_clerk: true,
  },
  {
    feature: 'Student Enrollment',
    admin: true,
    supervisor: true,
    admin_clerk: true,
  },
  {
    feature: 'Finance Management (Payments & Allocations)',
    admin: true,
    supervisor: false,
    admin_clerk: false,
  },
  {
    feature: 'Company Settings',
    admin: true,
    supervisor: false,
    admin_clerk: false,
  },
  {
    feature: 'Admin Settings (Danger Zone)',
    admin: true,
    supervisor: false,
    admin_clerk: false,
  },
];

const availableLogActions = [
    { action: 'user_login', description: 'When a user or admin logs in.' },
    { action: 'user_logout', description: 'When a user or admin logs out.' },
    { action: 'user_signup', description: 'When a new user signs up through the public form.' },
    { action: 'create_user', description: 'When an admin creates a new user/student/employee.' },
    { action: 'update_user', description: 'When an admin updates a user\'s profile.' },
    { action: 'update_user_role', description: 'When a role is added to a user (e.g., made a student).' },
    { action: 'delete_user', description: 'When a general user account is deleted.' },
    { action: 'import_data', description: 'When data is imported from a file.' },
    { action: 'clear_data', description: 'When data is cleared from the Danger Zone.' },
    { action: 'data_migration', description: 'When a data migration, like for payment numbers, is performed.' },
];


// --- Zod Schemas ---
const PermissionSchema = z.object({
  feature: z.string().min(1, 'Feature description cannot be empty.'),
  admin: z.boolean(),
  supervisor: z.boolean(),
  admin_clerk: z.boolean(),
});

const PermissionsDataSchema = z.object({
  permissions: z.array(PermissionSchema),
  updatedAt: z.string(), 
});
export type PermissionsData = z.infer<typeof PermissionsDataSchema>;
const UpdatePermissionsSchema = z.array(PermissionSchema);

const LogSettingSchema = z.object({
    action: z.string(),
    description: z.string(),
    enabled: z.boolean(),
});
export type LogSetting = z.infer<typeof LogSettingSchema>;
const LogSettingsSchema = z.array(LogSettingSchema);


// --- State Types ---
export type PermissionsState = {
  message?: string | null;
  error?: string | null;
};

export type LogSettingsState = {
  message?: string | null;
  error?: string | null;
}

export type ActionState = {
  message?: string;
  error?: string;
};


// --- Server Actions ---

/**
 * Fetches the roles and permissions data from Firestore.
 * If no data exists, it seeds the database with default values.
 */
export async function getPermissions(): Promise<PermissionsData> {
  const permissionsRef = doc(firestore, 'settings', 'rolesAndPermissions');
  
  try {
    const docSnap = await getDoc(permissionsRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      // Convert Timestamp to string before validating and returning
      if (data.updatedAt instanceof Timestamp) {
        data.updatedAt = data.updatedAt.toDate().toISOString();
      }
      
      const result = PermissionsDataSchema.safeParse(data);
      if (result.success) {
        return result.data;
      }
    }
    
    // If doc doesn't exist or data is invalid, seed with defaults
    const defaultData = {
      permissions: defaultPermissions,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(permissionsRef, {
        permissions: defaultPermissions,
        updatedAt: Timestamp.now(), // Store as Timestamp
    });
    return defaultData;

  } catch (error) {
    console.error("Error getting or seeding permissions:", error);
    // Return defaults in case of error
    return {
      permissions: defaultPermissions,
      updatedAt: new Date().toISOString(),
    };
  }
}

/**
 * Updates the roles and permissions data in Firestore.
 */
export async function updatePermissions(
  prevState: PermissionsState,
  formData: FormData
): Promise<PermissionsState> {
  const entries = formData.getAll('permissions');
  try {
    const permissions = entries.map(entry => JSON.parse(entry as string));
    
    const validatedData = UpdatePermissionsSchema.safeParse(permissions);

    if (!validatedData.success) {
      return { error: 'Invalid data format submitted.' };
    }
    
    const permissionsRef = doc(firestore, 'settings', 'rolesAndPermissions');
    await setDoc(permissionsRef, {
      permissions: validatedData.data,
      updatedAt: Timestamp.now(),
    });
    
    revalidatePath('/admin/dashboard/settings/roles');
    return { message: 'Roles and permissions updated successfully.' };

  } catch (e) {
    console.error('Error updating permissions:', e);
    if (e instanceof Error && e.message.includes('permission-denied')) {
        return { error: 'Database permission denied.' };
    }
    return { error: 'An unexpected error occurred while saving.' };
  }
}


/**
 * Fetches the audit log settings from Firestore.
 * If no settings exist, it seeds them. If new actions are defined in code,
 * it merges them with existing settings.
 */
export async function getLogSettings(): Promise<LogSetting[]> {
    const logSettingsRef = doc(firestore, 'settings', 'auditLog');
    try {
        const docSnap = await getDoc(logSettingsRef);
        let currentSettings: LogSetting[] = [];

        if (docSnap.exists() && docSnap.data().settings) {
            currentSettings = docSnap.data().settings as LogSetting[];
        }

        // Merge with available actions to add new ones
        const currentSettingsActions = new Set(currentSettings.map(s => s.action));
        const mergedSettings = [...currentSettings];

        availableLogActions.forEach(availableAction => {
            if (!currentSettingsActions.has(availableAction.action)) {
                mergedSettings.push({ ...availableAction, enabled: true }); // Add new action, enabled by default
            }
        });
        
        // Ensure the order matches the master list and remove any stale settings
        const finalSettings = availableLogActions.map(action => {
            const found = mergedSettings.find(s => s.action === action.action);
            return found || { ...action, enabled: true };
        });

        // If changes were made (new actions added), update Firestore
        if (finalSettings.length !== currentSettings.length) {
            await setDoc(logSettingsRef, { settings: finalSettings }, { merge: true });
        }

        return finalSettings;

    } catch (error) {
        console.error("Error getting or merging log settings:", error);
        return availableLogActions.map(action => ({ ...action, enabled: true }));
    }
}


/**
 * Updates the audit log settings in Firestore.
 */
export async function updateLogSettings(prevState: LogSettingsState, formData: FormData): Promise<LogSettingsState> {
    const settings: LogSetting[] = [];
    availableLogActions.forEach(action => {
        settings.push({
            action: action.action,
            description: action.description,
            enabled: formData.get(action.action) === 'on',
        });
    });

    const validatedData = LogSettingsSchema.safeParse(settings);
    if (!validatedData.success) {
        console.error(validatedData.error);
        return { error: "Invalid log settings data provided." };
    }

    try {
        const logSettingsRef = doc(firestore, 'settings', 'auditLog');
        await setDoc(logSettingsRef, { settings: validatedData.data });

        revalidatePath('/admin/dashboard/settings/logs');
        return { message: "Audit log settings updated successfully." };
    } catch (e) {
        console.error("Error updating log settings:", e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: "An unexpected error occurred." };
    }
}

async function deleteCollection(collectionName: string): Promise<number> {
    const collectionRef = collection(firestore, collectionName);
    const snapshot = await getDocs(collectionRef);
    if (snapshot.empty) {
        return 0;
    }

    const batch = writeBatch(firestore);
    snapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
    });
    await batch.commit();
    return snapshot.size;
}

async function handleClearAction(
    formData: FormData,
    collectionNames: string[],
    actionName: string
): Promise<ActionState> {
  const actorEmail = formData.get('actorEmail') as string | null;
  const actorName = formData.get('actorName') as string | null;
  const actorId = formData.get('actorId') as string | null;

  try {
    let totalDeleted = 0;
    for (const name of collectionNames) {
      totalDeleted += await deleteCollection(name);
    }
    
    const message = `Successfully deleted ${totalDeleted} record(s) from ${collectionNames.join(', ')}.`;

    await logAction({
        action: 'clear_data',
        user: { id: actorId, email: actorEmail, name: actorName },
        details: `Cleared ${actionName}: ${message}`,
    });
    
    revalidatePath('/admin/dashboard');

    return { message };
  } catch (e) {
    console.error(`Error clearing ${actionName}:`, e);
    return { error: `An unexpected error occurred while clearing ${actionName}.` };
  }
}

export async function clearGeneralUsers(prevState: ActionState, formData: FormData): Promise<ActionState> {
  const actorEmail = formData.get('actorEmail') as string | null;
  const actorName = formData.get('actorName') as string | null;
  const actorId = formData.get('actorId') as string | null;
  const admin = initializeAdminApp();
  const auth = admin.auth();

  try {
    const usersRef = collection(firestore, 'users');
    const snapshot = await getDocs(usersRef);
    const batch = writeBatch(firestore);
    let count = 0;

    for (const userDoc of snapshot.docs) {
      const userData = userDoc.data();
      const roles = userData.roles || [];
      
      if (roles.length === 1 && roles[0] === 'user') {
        const uidsToDelete: string[] = userData.authUids || [];
        for (const uid of uidsToDelete) {
          try {
            await auth.deleteUser(uid);
          } catch (authError: any) {
            // Ignore if user is not found in auth, but throw other errors
            if (authError.code !== 'auth/user-not-found') {
              throw authError;
            }
          }
        }
        batch.delete(userDoc.ref);
        count++;
      }
    }

    if (count === 0) {
      return { message: 'No general users found to delete.' };
    }

    await batch.commit();

    await logAction({
        action: 'clear_data',
        user: { id: actorId, email: actorEmail, name: actorName },
        details: `Cleared ${count} general user account(s).`,
    });

    revalidatePath('/admin/dashboard/users');
    return { message: `Successfully deleted ${count} general users.` };
  } catch (e) {
    console.error('Error clearing general users:', e);
    return { error: 'An unexpected error occurred while clearing general users.' };
  }
}

export async function clearStudents(prevState: ActionState, formData: FormData): Promise<ActionState> {
    const actorEmail = formData.get('actorEmail') as string | null;
    const actorName = formData.get('actorName') as string | null;
    const actorId = formData.get('actorId') as string | null;
    
    const admin = initializeAdminApp();
    const auth = admin.auth();

    try {
        const batch = writeBatch(firestore);

        const usersQuery = query(collection(firestore, 'users'), where('roles', 'array-contains', 'student'));
        const classesQuery = collection(firestore, 'classes');

        const [usersSnapshot, classesSnapshot] = await Promise.all([
            getDocs(usersQuery),
            getDocs(classesQuery)
        ]);
        
        if (usersSnapshot.empty) {
            return { message: 'No students found to clear.' };
        }

        const studentIds = new Set<string>();
        const uidsToDelete = new Set<string>();

        for (const doc of usersSnapshot.docs) {
            studentIds.add(doc.id);
            const userData = doc.data();
            const roles = userData.roles || [];

            // If the only role is 'student' (or 'student' and 'user'), mark auth records for deletion.
            const otherRoles = roles.filter((r: string) => r !== 'student' && r !== 'user');
            if (otherRoles.length === 0) {
                (userData.authUids || []).forEach((uid: string) => uidsToDelete.add(uid));
                batch.delete(doc.ref); // Delete the whole user document
            } else {
                // If they have other roles, just remove student-specific data
                batch.update(doc.ref, {
                    roles: arrayRemove('student'),
                    studentNumber: deleteField(),
                });
            }
        }
        
        // Delete associated auth users
        for (const uid of uidsToDelete) {
             try {
                await auth.deleteUser(uid);
            } catch (authError: any) {
                if (authError.code !== 'auth/user-not-found') {
                    console.error(`Failed to delete auth user ${uid}:`, authError.message);
                }
            }
        }

        // Update class documents: remove any enrollments for these students
        classesSnapshot.forEach(classDoc => {
            const classData = classDoc.data();
            const originalStudents = classData.enrolledStudents || [];
            const updatedStudents = originalStudents.filter((s: any) => !studentIds.has(s.studentId));

            if (originalStudents.length !== updatedStudents.length) {
                batch.update(classDoc.ref, { enrolledStudents: updatedStudents });
            }
        });
        
        // Delete related data from other collections for all cleared students
        const collectionsToDeleteFrom = ['payments', 'classResults', 'accountsPayable', 'refunds'];
        for (const studentId of studentIds) {
            for (const collectionName of collectionsToDeleteFrom) {
                const q = query(collection(firestore, collectionName), where('studentId', '==', studentId));
                const snapshot = await getDocs(q);
                snapshot.forEach(doc => batch.delete(doc.ref));
            }
        }
        
        await batch.commit();

        const count = studentIds.size;
        await logAction({
            action: 'clear_data',
            user: { id: actorId, email: actorEmail, name: actorName },
            details: `Cleared ${count} student(s) and all associated data.`,
        });

        revalidatePath('/admin/dashboard/users');
        revalidatePath('/admin/dashboard/students');
        return { message: `Successfully cleared ${count} students and all their associated data.` };

    } catch (e) {
        console.error('Error clearing students:', e);
        return { error: `An unexpected error occurred while clearing students: ${e instanceof Error ? e.message : String(e)}` };
    }
}


export async function clearEmployees(prevState: ActionState, formData: FormData): Promise<ActionState> {
  const actorEmail = formData.get('actorEmail') as string | null;
  const actorName = formData.get('actorName') as string | null;
  const actorId = formData.get('actorId') as string | null;
  
  try {
    const usersRef = collection(firestore, 'users');
    const snapshot = await getDocs(usersRef);
    const batch = writeBatch(firestore);
    let count = 0;

    for(const userDoc of snapshot.docs) {
      const userData = userDoc.data();
      const roles = userData.roles || [];
      if (roles.includes('employee')) {
        const updateData: { [key: string]: any } = {
            roles: arrayRemove('employee'),
            employeeNumber: deleteField(),
            payrollNumber: deleteField(),
            isInstructor: deleteField(),
            isManager: deleteField(),
            isTrainingManager: deleteField(),
            isClerk: deleteField()
        };
        batch.update(userDoc.ref, updateData);
        count++;

        // Clear from classes where they are instructors or managers
        const employeeId = userDoc.id;
        const classesAsInstructorQuery = query(collection(firestore, "classes"), where('instructorId', '==', employeeId));
        const classesAsInstructorSnap = await getDocs(classesAsInstructorQuery);
        classesAsInstructorSnap.forEach(doc => batch.update(doc.ref, { instructorId: '', instructorName: 'N/A' }));

        const classesAsManagerQuery = query(collection(firestore, "classes"), where('trainingManagerId', '==', employeeId));
        const classesAsManagerSnap = await getDocs(classesAsManagerQuery);
        classesAsManagerSnap.forEach(doc => batch.update(doc.ref, { trainingManagerId: '', trainingManagerName: 'N/A' }));
      }
    }

    if (count === 0) {
      return { message: 'No employees found to clear.' };
    }

    await batch.commit();

    await logAction({
        action: 'clear_data',
        user: { id: actorId, email: actorEmail, name: actorName },
        details: `Cleared ${count} employee role(s).`,
    });

    revalidatePath('/admin/dashboard/users');
    revalidatePath('/admin/dashboard/employees');
    return { message: `Successfully cleared ${count} employees.` };
  } catch (e) {
    console.error('Error clearing employees:', e);
    return { error: 'An unexpected error occurred while clearing employees.' };
  }
}

export async function clearClassDetails(prevState: ActionState, formData: FormData): Promise<ActionState> {
    return handleClearAction(formData, ['classes'], 'Class Details');
}

export async function clearCourseDetails(prevState: ActionState, formData: FormData): Promise<ActionState> {
    return handleClearAction(formData, ['courses', 'coursePrices'], 'Course Details');
}

export async function clearFinanceHistory(prevState: ActionState, formData: FormData): Promise<ActionState> {
    return handleClearAction(formData, ['payments', 'refunds', 'psiraSubmissions', 'accountsPayable'], 'Finance History');
}

export async function clearSampleDocs(prevState: ActionState, formData: FormData): Promise<ActionState> {
    return handleClearAction(formData, ['sampleDocuments'], 'Sample Documents');
}

export async function clearCompanyDetails(prevState: ActionState, formData: FormData): Promise<ActionState> {
  const actorEmail = formData.get('actorEmail') as string | null;
  const actorName = formData.get('actorName') as string | null;
  const actorId = formData.get('actorId') as string | null;

  try {
    await deleteDoc(doc(firestore, 'settings', 'companyDetails'));

     await logAction({
        action: 'clear_data',
        user: { id: actorId, email: actorEmail, name: actorName },
        details: 'Cleared Company Details.',
    });

    revalidatePath('/admin/dashboard/company');
    return { message: 'Successfully cleared company details.' };
  } catch (e) {
    console.error('Error clearing company details:', e);
    return { error: 'An unexpected error occurred while clearing company details.' };
  }
}

export async function clearSystemLogs(prevState: ActionState, formData: FormData): Promise<ActionState> {
    return handleClearAction(formData, ['logs'], 'System Audit Logs');
}

const migratePaymentNumbersSchema = z.object({
    migrationNumber: z.coerce.number().int().positive("Migration number must be a positive integer."),
});

export async function migratePaymentNumbers(prevState: ActionState, formData: FormData): Promise<ActionState> {
    const actorEmail = formData.get('actorEmail') as string | null;
    const actorName = formData.get('actorName') as string | null;
    const actorId = formData.get('actorId') as string | null;

    const validatedFields = migratePaymentNumbersSchema.safeParse({
        migrationNumber: formData.get('migrationNumber')
    });

    if (!validatedFields.success) {
        return { error: validatedFields.error.flatten().fieldErrors.migrationNumber?.[0] || 'Invalid number provided.' };
    }
    
    const { migrationNumber } = validatedFields.data;

    try {
        const paymentsRef = collection(firestore, 'payments');
        const paymentsSnapshot = await getDocs(paymentsRef);

        if (paymentsSnapshot.empty) {
            return { message: "No payments found to migrate." };
        }

        const batch = writeBatch(firestore);
        let migratedCount = 0;

        paymentsSnapshot.docs.forEach(doc => {
            const data = doc.data();
            const oldPaymentNumber = data.paymentNumber;

            if (typeof oldPaymentNumber === 'number') {
                const newPaymentNumber = oldPaymentNumber + migrationNumber;
                batch.update(doc.ref, { paymentNumber: newPaymentNumber });
                migratedCount++;
            }
        });

        if (migratedCount === 0) {
            return { message: "No payment numbers were eligible for migration." };
        }

        await batch.commit();

        const message = `Successfully migrated ${migratedCount} payment numbers by adding ${migrationNumber}.`;

        await logAction({
            action: 'data_migration',
            user: { id: actorId, email: actorEmail, name: actorName },
            details: `Migrated payment numbers. ${message}`,
        });

        revalidatePath('/admin/dashboard/finance');

        return { message };

    } catch (e) {
        console.error('Error migrating payment numbers:', e);
        return { error: 'An unexpected error occurred during payment number migration.' };
    }
}

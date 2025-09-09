

'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, orderBy, limit, writeBatch, deleteField, doc, deleteDoc, getDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { getCourses } from './courses/actions';
import { getClasses } from './classes/actions';
import { isBefore, isAfter, parseISO, endOfDay, format } from 'date-fns';
import { logAction } from '@/lib/logger';
import * as admin from 'firebase-admin';
import { getRatingCriteria, getAppRatingsGroupedByCriterion, type MasterRatingCriterion } from './settings/ratings/actions';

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


const userSchema = z.object({
    firstName: z.string().min(2, { message: 'First name must be at least 2 characters.' }),
    surname: z.string().min(2, { message: 'Surname must be at least 2 characters.' }),
    email: z.string().email({ message: 'Please enter a valid email address.' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }).optional(),
    role: z.enum(['student', 'employee']),
    identityNumber: z.string().optional(),
    payrollNumber: z.string().optional(),
    isInstructor: z.boolean().optional(),
    address: z.string().optional(),
    cellNumber: z.string().optional(),
    idPhotoDataUri: z.string().optional(),
    psiraNumber: z.string().optional(),
    isManager: z.boolean().optional(),
    isTrainingManager: z.boolean().optional(),
    isClerk: z.boolean().optional(),
    createdAt: z.string().optional(),
    actor: z.object({
        id: z.string().optional(),
        email: z.string().optional(),
        name: z.string().optional(),
    }).optional(),
});

export type UserState = {
    message?: string | null;
    error?: string | null;
    userId?: string | null;
};

export async function addUser(prevState: UserState, formData: FormData): Promise<UserState> {
    const rawData = {
        ...Object.fromEntries(formData.entries()),
        isInstructor: formData.get('isInstructor') === 'on',
        isManager: formData.get('isManager') === 'on',
        isTrainingManager: formData.get('isTrainingManager') === 'on',
        isClerk: formData.get('isClerk') === 'on',
    };
    
    // This is a temporary fix to get actor info without changing all forms
    // In a real app, actor info would be passed from a session.
    const actor = { id: rawData.actorId, email: rawData.actorEmail, name: rawData.actorName } as any;

    const validatedFields = userSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            error: 'Invalid user data. Please check your input and try again.',
        };
    }

    const { firstName, surname, email, password, role, identityNumber, payrollNumber, isInstructor, address, cellNumber, idPhotoDataUri, psiraNumber, isManager, isTrainingManager, isClerk, createdAt } = validatedFields.data;
    const name = `${firstName} ${surname}`;
    const creationDate = createdAt ? new Date(createdAt).toISOString() : new Date().toISOString();


    if (role === 'student') {
        if (!identityNumber || identityNumber.trim() === '') return { error: 'Identity number is required for students.' };
        if (!address || address.trim() === '') return { error: 'Full address is required for students.' };
        if (!cellNumber || cellNumber.trim() === '') return { error: 'Cell number is required for students.' };
    }
    
    if (role === 'employee' && (!identityNumber || identityNumber.trim() === '')) {
        return {
            error: `Identity number is required for employees.`,
        };
    }

    try {
        const usersRef = collection(firestore, 'users');
        
        // Check for existing email to decide whether to update or create.
        const emailQuery = query(usersRef, where('email', '==', email));
        const emailSnapshot = await getDocs(emailQuery);
        const existingUserDoc = emailSnapshot.empty ? null : emailSnapshot.docs[0];

        // Check for existing Identity Number, but only if it's provided.
        if (identityNumber) {
            const idQuery = query(usersRef, where('identityNumber', '==', identityNumber));
            const idSnapshot = await getDocs(idQuery);
            if (!idSnapshot.empty) {
                // An ID number exists. Check if it belongs to the same user we found via email.
                const userWithId = idSnapshot.docs[0];
                if (!existingUserDoc || userWithId.id !== existingUserDoc.id) {
                     return { error: `This Identity Number is already registered to another user (${userWithId.data().name}).` };
                }
            }
        }
        
        // Check for existing PSIRA Number, unless it's "pending"
        if (psiraNumber && psiraNumber.trim().toLowerCase() !== 'pending') {
            const psiraQuery = query(usersRef, where('psiraNumber', '==', psiraNumber));
            const psiraSnapshot = await getDocs(psiraQuery);
            if (!psiraSnapshot.empty) {
                const userWithPsira = psiraSnapshot.docs[0];
                if (!existingUserDoc || userWithPsira.id !== existingUserDoc.id) {
                    return { error: `This PSIRA Number is already registered to another user (${userWithPsira.data().name}).` };
                }
            }
        }


        if (existingUserDoc) {
            // User exists, so we update them by adding the new role.
            const existingUserData = existingUserDoc.data();

            if (existingUserData.roles && existingUserData.roles.includes(role)) {
                return { error: `This user is already registered as a ${role}.` };
            }

            const updateData: { [key: string]: any } = {
                roles: [...(existingUserData.roles || []), role],
            };
            
            if (idPhotoDataUri) {
                updateData.idPhotoDataUri = idPhotoDataUri;
            }
            
            let newNumber;
            if (role === 'student') {
                const year = new Date().getFullYear();
                const prefix = `stu${year}`;
                const studentsQuery = query(collection(firestore, 'users'), where('studentNumber', '>=', prefix), where('studentNumber', '<', `stu${year + 1}`), orderBy('studentNumber', 'desc'), limit(1));
                const studentsSnapshot = await getDocs(studentsQuery);
                let newStudentNumber;
                if (studentsSnapshot.empty) {
                    newStudentNumber = `${prefix}0001`;
                } else {
                    const lastStudentNumber = studentsSnapshot.docs[0].data().studentNumber;
                    const lastSequence = parseInt(lastStudentNumber.substring(7), 10);
                    newStudentNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
                }
                updateData.studentNumber = newStudentNumber;
                updateData.identityNumber = identityNumber;
                updateData.address = address;
                updateData.cellNumber = cellNumber;
                updateData.psiraNumber = psiraNumber;
                newNumber = newStudentNumber;
            } else if (role === 'employee') {
                const year = new Date().getFullYear();
                const prefix = `emp${year}`;
                const employeesQuery = query(collection(firestore, 'users'), where('employeeNumber', '>=', `${prefix}0000`), where('employeeNumber', '<', `emp${year + 1}0000`), orderBy('employeeNumber', 'desc'), limit(1));
                const employeesSnapshot = await getDocs(employeesQuery);
                let newEmployeeNumber;
                if (employeesSnapshot.empty) {
                    newEmployeeNumber = `${prefix}0001`;
                } else {
                    const lastEmployeeNumber = employeesSnapshot.docs[0].data().employeeNumber;
                    const lastSequence = parseInt(lastEmployeeNumber.substring(7), 10);
                    newEmployeeNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
                }
                updateData.employeeNumber = newEmployeeNumber;
                updateData.identityNumber = identityNumber;
                updateData.address = address;
                updateData.cellNumber = cellNumber;
                if (payrollNumber) {
                    updateData.payrollNumber = payrollNumber;
                }
                updateData.psiraNumber = psiraNumber;
                updateData.isInstructor = isInstructor ?? false;
                updateData.isManager = isManager ?? false;
                updateData.isTrainingManager = isTrainingManager ?? false;
                updateData.isClerk = isClerk ?? false;
                newNumber = newEmployeeNumber;
            }
            
            await updateDoc(existingUserDoc.ref, updateData);
            
            await logAction({
                action: 'update_user_role',
                user: actor,
                details: `Added role '${role}' to user ${email}.`,
            });
            
            const numberType = role === 'student' ? 'student number' : 'employee number';
            return { message: `Successfully added ${role} role to user ${email}. Their new ${numberType} is ${newNumber}.` };

        } else {
            // User does not exist, create a new one.
            if (!password) {
                return { error: 'Password is required for new users.' };
            }

            const userData: { [key: string]: any } = {
                name,
                firstName,
                surname,
                email,
                password, // In a real app, you MUST hash the password before storing it.
                roles: [role],
                identityNumber,
                address,
                cellNumber,
                psiraNumber: psiraNumber || '',
                idPhotoDataUri: idPhotoDataUri || '',
                createdAt: creationDate,
            };

            let newNumber;
            if (role === 'student') {
                const year = new Date().getFullYear();
                const prefix = `stu${year}`;
                const studentsQuery = query(collection(firestore, 'users'), where('studentNumber', '>=', prefix), where('studentNumber', '<', `stu${year + 1}`), orderBy('studentNumber', 'desc'), limit(1));
                const studentsSnapshot = await getDocs(studentsQuery);
                let newStudentNumber;
                if (studentsSnapshot.empty) {
                    newStudentNumber = `${prefix}0001`;
                } else {
                    const lastStudentNumber = studentsSnapshot.docs[0].data().studentNumber;
                    const lastSequence = parseInt(lastStudentNumber.substring(7), 10);
                    newStudentNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
                }
                userData.studentNumber = newStudentNumber;
                newNumber = newStudentNumber;
            } else if (role === 'employee') {
                const year = new Date().getFullYear();
                const prefix = `emp${year}`;
                const employeesQuery = query(collection(firestore, 'users'), where('employeeNumber', '>=', `${prefix}0000`), where('employeeNumber', '<', `emp${year + 1}0000`), orderBy('employeeNumber', 'desc'), limit(1));
                const employeesSnapshot = await getDocs(employeesQuery);
                let newEmployeeNumber;
                if (employeesSnapshot.empty) {
                    newEmployeeNumber = `${prefix}0001`;
                } else {
                    const lastEmployeeNumber = employeesSnapshot.docs[0].data().employeeNumber;
                    const lastSequence = parseInt(lastEmployeeNumber.substring(7), 10);
                    newEmployeeNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
                }
                userData.employeeNumber = newEmployeeNumber;
                if (payrollNumber) {
                    userData.payrollNumber = payrollNumber;
                }
                userData.isInstructor = isInstructor ?? false;
                userData.isManager = isManager ?? false;
                userData.isTrainingManager = isTrainingManager ?? false;
                userData.isClerk = isClerk ?? false;
                newNumber = newEmployeeNumber;
            }

            const newDoc = await addDoc(usersRef, userData);
            
            await logAction({
                action: 'create_user',
                user: actor,
                details: `Created new user ${name} (${email}) with role '${role}'. ID: ${newDoc.id}`,
            });
            
            const numberType = role === 'student' ? 'student number' : 'employee number';
            return { message: `Successfully added ${role}: ${name} (${email}). Their ${numberType} is ${newNumber}.` };
        }

    } catch (e) {
        console.error('Error adding/updating user: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return {
            error: 'An unexpected error occurred while adding or updating the user.',
        };
    }
}

export async function addStudentRoleToUser(userId: string): Promise<UserState> {
    if (!userId) {
        return { error: 'User ID is missing.' };
    }

    try {
        const userRef = doc(firestore, 'users', userId);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            return { error: 'User not found.' };
        }

        const userData = userSnap.data();
        if (userData.roles && userData.roles.includes('student')) {
            return { error: 'This user is already a student.' };
        }
        
        const year = new Date().getFullYear();
        const prefix = `stu${year}`;
        const studentsQuery = query(collection(firestore, 'users'), where('studentNumber', '>=', prefix), where('studentNumber', '<', `stu${year + 1}`), orderBy('studentNumber', 'desc'), limit(1));
        const studentsSnapshot = await getDocs(studentsQuery);
        let newStudentNumber;

        if (studentsSnapshot.empty) {
            newStudentNumber = `${prefix}0001`;
        } else {
            const lastStudentNumber = studentsSnapshot.docs[0].data().studentNumber;
            const lastSequence = parseInt(lastStudentNumber.substring(7), 10);
            newStudentNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
        }
        
        await updateDoc(userRef, {
            roles: arrayUnion('student'),
            studentNumber: newStudentNumber,
        });

        revalidatePath('/admin/dashboard/users');
        
         await logAction({
            action: 'update_user_role',
            user: { id: 'SYSTEM', name: 'System Action' },
            details: `Added 'student' role to user ${userData.name} (${userData.email}).`,
        });

        return { message: `Successfully added student role to ${userData.name}. Please complete their student details.`, userId: userId };
    } catch (e) {
        console.error('Error adding student role:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function addEmployeeRoleToUser(userId: string): Promise<UserState> {
    if (!userId) {
        return { error: 'User ID is missing.' };
    }

    try {
        const userRef = doc(firestore, 'users', userId);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            return { error: 'User not found.' };
        }

        const userData = userSnap.data();
        if (userData.roles && userData.roles.includes('employee')) {
            return { error: 'This user is already an employee.' };
        }
        
        const year = new Date().getFullYear();
        const prefix = `emp${year}`;
        const employeesQuery = query(collection(firestore, 'users'), where('employeeNumber', '>=', `${prefix}0000`), where('employeeNumber', '<', `emp${year + 1}0000`), orderBy('employeeNumber', 'desc'), limit(1));
        const employeesSnapshot = await getDocs(employeesQuery);
        let newEmployeeNumber;
        
        if (employeesSnapshot.empty) {
            newEmployeeNumber = `${prefix}0001`;
        } else {
            const lastEmployeeNumber = employeesSnapshot.docs[0].data().employeeNumber;
            const lastSequence = parseInt(lastEmployeeNumber.substring(7), 10);
            newEmployeeNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
        }
        
        await updateDoc(userRef, {
            roles: arrayUnion('employee'),
            employeeNumber: newEmployeeNumber,
        });

        revalidatePath('/admin/dashboard/users');
        
         await logAction({
            action: 'update_user_role',
            user: { id: 'SYSTEM', name: 'System Action' },
            details: `Added 'employee' role to user ${userData.name} (${userData.email}).`,
        });

        return { message: `Successfully added employee role to ${userData.name}. Please complete their employee details.`, userId: userId };
    } catch (e) {
        console.error('Error adding employee role:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function deleteSelectedStudents(studentIds: string[]): Promise<{ message?: string; error?: string }> {
    if (!studentIds || studentIds.length === 0) {
        return { error: "No students selected for deletion." };
    }
    const admin = initializeAdminApp();

    try {
        const auth = admin.auth();
        const db = admin.firestore();

        let deletedCount = 0;
        let rolesRemovedCount = 0;
        const errors: string[] = [];

        // Pre-fetch all classes to avoid multiple reads inside the loop
        const allClassesSnapshot = await db.collection("classes").get();
        const classes = allClassesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        for (const studentId of studentIds) {
            const batch = db.batch();
            try {
                const userRef = db.collection('users').doc(studentId);
                const userSnap = await userRef.get();

                if (!userSnap.exists) {
                    errors.push(`User ${studentId} not found.`);
                    continue;
                }

                const userData = userSnap.data()!;
                const roles: string[] = userData.roles || [];

                // Find all classes this student is enrolled in and update them in the batch
                for (const classDoc of classes) {
                    const enrolledStudents = (classDoc.enrolledStudents || []) as any[];
                    if (enrolledStudents.some(s => s.studentId === studentId)) {
                        const updatedStudents = enrolledStudents.filter(s => s.studentId !== studentId);
                        batch.update(db.collection("classes").doc(classDoc.id), { enrolledStudents: updatedStudents });
                    }
                }
                
                // Batch delete related financial and result records
                const collectionsToDelete = ['payments', 'classResults', 'accountsPayable', 'refunds'];
                for (const collectionName of collectionsToDelete) {
                    const q = db.collection(collectionName).where('studentId', '==', studentId);
                    const snapshot = await q.get();
                    snapshot.forEach(doc => batch.delete(doc.ref));
                }
                

                // Decide whether to delete the user or just remove the role
                const otherRoles = roles.filter(r => r !== 'student' && r !== 'user');
                if (otherRoles.length > 0) {
                    batch.update(userRef, {
                        roles: admin.firestore.FieldValue.arrayRemove('student'),
                        studentNumber: admin.firestore.FieldValue.delete(),
                    });
                    rolesRemovedCount++;
                } else {
                    const authUids: string[] = userData.authUids || [];
                    for (const uid of authUids) {
                        try {
                            await auth.deleteUser(uid);
                        } catch (authError: any) {
                            if (authError.code !== 'auth/user-not-found') {
                                console.error(`Failed to delete auth user ${uid}: ${authError.message}`);
                            }
                        }
                    }
                    batch.delete(userRef);
                    deletedCount++;
                }
                
                await batch.commit();

            } catch (e: any) {
                console.error(`Failed to process student ${studentId}:`, e);
                errors.push(studentId);
            }
        }
         
        let message = '';
        if (deletedCount > 0) message += `Successfully deleted ${deletedCount} student account(s). `;
        if (rolesRemovedCount > 0) message += `Successfully removed student role from ${rolesRemovedCount} user(s). `;
        
        if (errors.length > 0) {
            return { error: `${message}Failed to process ${errors.length} student(s).` };
        }

        revalidatePath('/admin/dashboard/students');
        revalidatePath('/admin/dashboard/users');
        revalidatePath('/admin/dashboard/reports/accounts-payable');
        return { message: `${message}All associated data has been removed.` };

    } catch (e: any) {
        console.error('An unexpected error occurred during the deletion process:', e);
        return { error: `An unexpected error occurred during the deletion process. Please check the console for details. Details: ${e.message}` };
    }
}


const importedUserSchema = z.object({
    firstName: z.string(),
    surname: z.string(),
    email: z.string().email(),
    password: z.string().min(6).optional(),
    identityNumber: z.string().optional(),
    address: z.string().optional(),
    cellNumber: z.string().optional(),
});
const importedUsersArraySchema = z.array(importedUserSchema);

export async function importUsers(data: any[], role: 'student' | 'employee'): Promise<{message?: string; error?: string}> {
    const validation = importedUsersArraySchema.safeParse(data);
    if (!validation.success) {
        console.error("Import validation error:", validation.error.flatten());
        return { error: 'The provided data has an invalid structure. Please check the file and try again.' };
    }

    const usersToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    const usersRef = collection(firestore, 'users');

    for (const [index, user] of usersToImport.entries()) {
        try {
            const name = `${user.firstName} ${user.surname}`;
            const emailQuery = query(usersRef, where('email', '==', user.email));
            const emailSnapshot = await getDocs(emailQuery);
            const existingUserDoc = emailSnapshot.empty ? null : emailSnapshot.docs[0];

            if (existingUserDoc) {
                // Update existing user
                const existingUserData = existingUserDoc.data();
                if (existingUserData.roles && existingUserData.roles.includes(role)) {
                    continue; // Skip if already has this role
                }
                 await updateDoc(existingUserDoc.ref, { roles: arrayUnion(role), ...user });
            } else {
                // Create new user
                if (!user.password) {
                    throw new Error(`Password is required for new user at row ${index + 2} (${user.email}).`);
                }
                const baseData = {
                    name,
                    ...user,
                    roles: [role, 'user'],
                    createdAt: new Date().toISOString(),
                }

                if (role === 'student') {
                    const year = new Date().getFullYear();
                    const prefix = `stu${year}`;
                    const studentsQuery = query(collection(firestore, 'users'), where('studentNumber', '>=', prefix), where('studentNumber', '<', `stu${year + 1}`), orderBy('studentNumber', 'desc'), limit(1));
                    const studentsSnapshot = await getDocs(studentsQuery);
                    let newStudentNumber;
                    if (studentsSnapshot.empty) {
                        newStudentNumber = `${prefix}0001`;
                    } else {
                        const lastStudentNumber = studentsSnapshot.docs[0].data().studentNumber;
                        const lastSequence = parseInt(lastStudentNumber.substring(7), 10);
                        newStudentNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
                    }
                    await addDoc(usersRef, { ...baseData, studentNumber: newStudentNumber });
                } else {
                    // Logic for employee number generation if needed
                     await addDoc(usersRef, baseData);
                }
            }
            successCount++;
        } catch (e: any) {
            errorCount++;
            errors.push(`Row ${index + 2}: ${e.message}`);
        }
    }

    revalidatePath('/admin/dashboard/users');
    revalidatePath('/admin/dashboard/students');

    if (errorCount > 0) {
        return { error: `Import finished with errors. ${successCount} records imported, ${errorCount} failed. Errors: ${errors.slice(0, 3).join(', ')}...`};
    }
    
    return { message: `Successfully imported ${successCount} user records.` };
}


export type UserData = {
  id: string;
  name: string;
  firstName?: string;
  surname?: string;
  email: string;
  roles: Array<'admin' | 'student' | 'employee' | 'user' | 'supervisor' | 'admin_clerk'>;
  studentNumber?: string;
  employeeNumber?: string;
  userNumber?: string;
  identityNumber?: string;
  payrollNumber?: string;
  isInstructor?: boolean;
  address?: string;
  cellNumber?: string;
  idPhotoDataUri?: string;
  psiraNumber?: string;
  authCode?: string;
  isManager?: boolean;
  isTrainingManager?: boolean;
  isClerk?: boolean;
  createdAt?: string;
  authUids?: string[];
};

export async function getUsers(): Promise<UserData[]> {
    try {
        const usersCollection = collection(firestore, 'users');
        const usersSnapshot = await getDocs(usersCollection);
        const usersList = usersSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name,
                firstName: data.firstName,
                surname: data.surname,
                email: data.email,
                roles: data.roles || (data.role ? [data.role] : []), // Backward compatibility
                studentNumber: data.studentNumber,
                employeeNumber: data.employeeNumber,
                userNumber: data.userNumber,
                identityNumber: data.identityNumber,
                payrollNumber: data.payrollNumber,
                isInstructor: data.isInstructor,
                address: data.address,
                cellNumber: data.cellNumber,
                idPhotoDataUri: data.idPhotoDataUri,
                psiraNumber: data.psiraNumber,
                authCode: data.authCode,
                isManager: data.isManager,
                isTrainingManager: data.isTrainingManager,
                isClerk: data.isClerk,
                createdAt: data.createdAt,
                authUids: data.authUids,
            };
        });
        return usersList as UserData[];
    } catch (e) {
        console.error('Error fetching users: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            console.error("Firestore permission denied. Check your security rules.");
        }
        return [];
    }
}

export async function getAdminUser(): Promise<UserData | null> {
    try {
        const usersRef = collection(firestore, 'users');
        const q = query(usersRef, where('roles', 'array-contains', 'admin'), limit(1));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            console.warn("No admin user found for settings page.");
            return null;
        }

        const userDoc = querySnapshot.docs[0];
        const data = userDoc.data();

        return {
            id: userDoc.id,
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
            idPhotoDataUri: data.idPhotoDataUri,
            psiraNumber: data.psiraNumber,
            authCode: data.authCode,
            isManager: data.isManager,
            isTrainingManager: data.isTrainingManager,
            isClerk: data.isClerk,
            createdAt: data.createdAt,
        } as UserData;

    } catch (e) {
        console.error('Error fetching admin user: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            console.error("Firestore permission denied. Check your security rules.");
        }
        return null;
    }
}


export async function logout() {
  // In a real app, you'd invalidate the user's session.
  redirect('/');
}

export type UserDeleteState = {
    message?: string | null;
    error?: string | null;
};

export async function deleteGeneralUser(userId: string): Promise<UserDeleteState> {
    if (!userId) {
        return { error: 'User ID is missing.' };
    }
    
    const admin = initializeAdminApp();
    const auth = admin.auth();

    try {
        const userRef = doc(firestore, 'users', userId);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            return { error: 'User not found in database.' };
        }

        const userData = userSnap.data();
        const roles: string[] = userData.roles || [];

        const isGeneralUser = roles.length === 1 && roles.includes('user');
        
        if (!isGeneralUser) {
            return { error: 'This action can only delete general users. This user has other roles.' };
        }
        
        const authUids: string[] = userData.authUids || [userSnap.id]; // Fallback to doc ID if authUids is missing
        for (const uid of authUids) {
            try {
                await auth.deleteUser(uid);
            } catch (authError: any) {
                // If user not found in auth, we can ignore and proceed with DB deletion
                if (authError.code !== 'auth/user-not-found') {
                    throw new Error(`Failed to delete auth user ${uid}: ${authError.message}`);
                }
            }
        }

        await deleteDoc(userRef);
        
        await logAction({
            action: 'delete_user',
            user: { id: 'N/A', name: 'Admin Action' },
            details: `Deleted general user ${userData.name} (${userData.email}).`,
        });

        revalidatePath('/admin/dashboard/users');
        return { message: `User ${userData.name} deleted successfully.` };

    } catch (e) {
        console.error('Error deleting user:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while deleting the user.' };
    }
}

export type ClassEnrollmentStats = {
    name: string;
    grade: string;
    startDate: string;
    endDate: string;
    enrolled: number;
    available: number;
};

export type YearlyEnrollment = {
    year: string;
    E?: number;
    D?: number;
    C?: number;
    B?: number;
    A?: number;
    AR?: number;
    Other?: number;
};

export type AppRatingSummary = {
    criterionId: string;
    name: string;
    average: number;
    count: number;
}

export type DashboardStats = {
    totalStudents: number;
    totalEmployees: number;
    totalCourses: number;
    activeClasses: number;
    classEnrollment: ClassEnrollmentStats[];
    yearlyEnrollmentByGrade: YearlyEnrollment[];
    appRatings: AppRatingSummary[];
};

export async function getDashboardStats(): Promise<DashboardStats> {
    try {
        const [allUsers, courses, classes, ratingCriteria, ratingsByCriterion] = await Promise.all([
            getUsers(),
            getCourses(),
            getClasses(),
            getRatingCriteria(),
            getAppRatingsGroupedByCriterion(),
        ]);

        const totalStudents = allUsers.filter(u => u.roles.includes('student')).length;
        const totalEmployees = allUsers.filter(u => u.roles.includes('employee')).length;
        const totalCourses = courses.length;

        const classEnrollment: ClassEnrollmentStats[] = [];
        const yearlyEnrollmentMap = new Map<string, YearlyEnrollment>();


        const activeClasses = classes.filter(c => {
            const enrolled = c.enrolledStudents?.length || 0;
            const available = c.classCapacity - enrolled;
            
            classEnrollment.push({
                name: c.courseName,
                grade: c.courseCode || 'Other',
                startDate: c.startDate,
                endDate: c.endDate,
                enrolled: enrolled,
                available: available,
            });

            // Process yearly enrollment data
            const startDate = parseISO(c.startDate);
            const yearKey = format(startDate, 'yyyy');
            const grade = (c.courseCode || 'Other') as keyof Omit<YearlyEnrollment, 'year'>;

            if (!yearlyEnrollmentMap.has(yearKey)) {
                yearlyEnrollmentMap.set(yearKey, { year: yearKey });
            }
            const yearData = yearlyEnrollmentMap.get(yearKey)!;
            yearData[grade] = (yearData[grade] || 0) + enrolled;

            // Determine if class is active
            const now = new Date();
            if (!c.startDate || !c.endDate) return false;
            const start = parseISO(c.startDate);
            const end = endOfDay(parseISO(c.endDate));
            return !isBefore(now, start) && !isAfter(now, end);
        }).length;
        
        const gradeOrder = ['E', 'D', 'C', 'B', 'A', 'AR'];
        classEnrollment.sort((a, b) => {
            const indexA = gradeOrder.indexOf(a.grade);
            const indexB = gradeOrder.indexOf(b.grade);
            if (indexA === -1) return 1;
            if (indexB === -1) return -1;
            if (indexA !== indexB) return indexA - indexB;
            return a.name.localeCompare(b.name);
        });

        const yearlyEnrollmentByGrade = Array.from(yearlyEnrollmentMap.values()).sort((a, b) => {
            return a.year.localeCompare(b.year);
        });
        
        const appRatings: AppRatingSummary[] = ratingCriteria.map(criterion => {
            const ratingData = ratingsByCriterion[criterion.id];
            const average = ratingData ? ratingData.total / ratingData.count : 0;
            const count = ratingData ? ratingData.count : 0;
            return {
                criterionId: criterion.id,
                name: criterion.name,
                average,
                count,
            };
        });


        return {
            totalStudents,
            totalEmployees,
            totalCourses,
            activeClasses,
            classEnrollment,
            yearlyEnrollmentByGrade,
            appRatings,
        };
    } catch (e) {
        console.error("Error fetching dashboard stats:", e);
        // In case of permissions error on any of the fetches, return zeros
        return {
            totalStudents: 0,
            totalEmployees: 0,
            totalCourses: 0,
            activeClasses: 0,
            classEnrollment: [],
            yearlyEnrollmentByGrade: [],
            appRatings: [],
        };
    }
}

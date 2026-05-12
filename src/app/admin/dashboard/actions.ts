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
    const admin = initializeAdminApp();
    const db = admin.firestore();
    
    const rawData = {
        ...Object.fromEntries(formData.entries()),
        isInstructor: formData.get('isInstructor') === 'on',
        isManager: formData.get('isManager') === 'on',
        isTrainingManager: formData.get('isTrainingManager') === 'on',
        isClerk: formData.get('isClerk') === 'on',
    };
    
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
        return { error: `Identity number is required for employees.` };
    }

    try {
        const usersRef = db.collection('users');
        
        // Check for existing email
        const emailSnapshot = await usersRef.where('email', '==', email).limit(1).get();
        const existingUserDoc = emailSnapshot.empty ? null : emailSnapshot.docs[0];

        if (existingUserDoc) {
            const existingUserData = existingUserDoc.data();
            const currentRoles = existingUserData.roles || [];
            if (currentRoles.includes(role)) {
                return { error: `This user is already registered as a ${role}.` };
            }

            const updateData: any = {
                roles: admin.firestore.FieldValue.arrayUnion(role),
            };
            
            if (idPhotoDataUri) updateData.idPhotoDataUri = idPhotoDataUri;
            
            let newNumber;
            if (role === 'student') {
                const year = new Date().getFullYear();
                const prefix = `stu${year}`;
                const lastStudent = await usersRef.where('studentNumber', '>=', prefix).where('studentNumber', '<', `stu${year + 1}`).orderBy('studentNumber', 'desc').limit(1).get();
                if (lastStudent.empty) {
                    newNumber = `${prefix}0001`;
                } else {
                    const lastSequence = parseInt(lastStudent.docs[0].data().studentNumber.substring(7), 10);
                    newNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
                }
                updateData.studentNumber = newNumber;
            } else if (role === 'employee') {
                const year = new Date().getFullYear();
                const prefix = `emp${year}`;
                const lastEmp = await usersRef.where('employeeNumber', '>=', prefix).where('employeeNumber', '<', `emp${year + 1}`).orderBy('employeeNumber', 'desc').limit(1).get();
                if (lastEmp.empty) {
                    newNumber = `${prefix}0001`;
                } else {
                    const lastSequence = parseInt(lastEmp.docs[0].data().employeeNumber.substring(7), 10);
                    newNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
                }
                updateData.employeeNumber = newNumber;
            }

            await existingUserDoc.ref.update(updateData);
            return { message: `Successfully added ${role} role to user ${email}.` };

        } else {
            // Create new user using admin SDK
            const userData: any = {
                name, firstName, surname, email, password,
                roles: [role, 'user'],
                identityNumber, address, cellNumber, psiraNumber: psiraNumber || '',
                idPhotoDataUri: idPhotoDataUri || '',
                createdAt: creationDate,
            };

            if (role === 'student') {
                const year = new Date().getFullYear();
                const prefix = `stu${year}`;
                const lastStudent = await usersRef.where('studentNumber', '>=', prefix).orderBy('studentNumber', 'desc').limit(1).get();
                userData.studentNumber = lastStudent.empty ? `${prefix}0001` : `${prefix}${(parseInt(lastStudent.docs[0].data().studentNumber.substring(7), 10) + 1).toString().padStart(4, '0')}`;
            } else {
                const year = new Date().getFullYear();
                const prefix = `emp${year}`;
                const lastEmp = await usersRef.where('employeeNumber', '>=', prefix).orderBy('employeeNumber', 'desc').limit(1).get();
                userData.employeeNumber = lastEmp.empty ? `${prefix}0001` : `${prefix}${(parseInt(lastEmp.docs[0].data().employeeNumber.substring(7), 10) + 1).toString().padStart(4, '0')}`;
                userData.isInstructor = isInstructor || false;
            }

            await usersRef.add(userData);
            revalidatePath('/admin/dashboard/users');
            return { message: `Successfully added ${role}: ${name}.` };
        }
    } catch (e) {
        console.error('Error adding/updating user: ', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function addStudentRoleToUser(userId: string): Promise<UserState> {
    const admin = initializeAdminApp();
    const db = admin.firestore();
    try {
        const userRef = db.collection('users').doc(userId);
        const userSnap = await userRef.get();
        if (!userSnap.exists) return { error: 'User not found.' };

        const year = new Date().getFullYear();
        const prefix = `stu${year}`;
        const lastStudent = await db.collection('users').where('studentNumber', '>=', prefix).orderBy('studentNumber', 'desc').limit(1).get();
        const newNumber = lastStudent.empty ? `${prefix}0001` : `${prefix}${(parseInt(lastStudent.docs[0].data().studentNumber.substring(7), 10) + 1).toString().padStart(4, '0')}`;

        await userRef.update({
            roles: admin.firestore.FieldValue.arrayUnion('student'),
            studentNumber: newNumber
        });

        revalidatePath('/admin/dashboard/users');
        return { message: 'Student role added.', userId };
    } catch (e) {
        return { error: 'Error adding role.' };
    }
}

export async function addEmployeeRoleToUser(userId: string): Promise<UserState> {
    const admin = initializeAdminApp();
    const db = admin.firestore();
    try {
        const userRef = db.collection('users').doc(userId);
        const year = new Date().getFullYear();
        const prefix = `emp${year}`;
        const lastEmp = await db.collection('users').where('employeeNumber', '>=', prefix).orderBy('employeeNumber', 'desc').limit(1).get();
        const newNumber = lastEmp.empty ? `${prefix}0001` : `${prefix}${(parseInt(lastEmp.docs[0].data().employeeNumber.substring(7), 10) + 1).toString().padStart(4, '0')}`;

        await userRef.update({
            roles: admin.firestore.FieldValue.arrayUnion('employee'),
            employeeNumber: newNumber
        });

        revalidatePath('/admin/dashboard/users');
        return { message: 'Employee role added.', userId };
    } catch (e) {
        return { error: 'Error adding role.' };
    }
}

export async function deleteSelectedStudents(studentIds: string[]): Promise<{ message?: string; error?: string }> {
    if (!studentIds || studentIds.length === 0) return { error: "No students selected." };
    const admin = initializeAdminApp();
    const db = admin.firestore();
    const auth = admin.auth();

    try {
        for (const id of studentIds) {
            const userRef = db.collection('users').doc(id);
            const userSnap = await userRef.get();
            if (userSnap.exists) {
                const userData = userSnap.data()!;
                const otherRoles = (userData.roles || []).filter((r: string) => r !== 'student');
                if (otherRoles.length > 0) {
                    await userRef.update({
                        roles: admin.firestore.FieldValue.arrayRemove('student'),
                        studentNumber: admin.firestore.FieldValue.delete()
                    });
                } else {
                    const uids = userData.authUids || [id];
                    for (const uid of uids) {
                        try { await auth.deleteUser(uid); } catch(e) {}
                    }
                    await userRef.delete();
                }
            }
        }
        revalidatePath('/admin/dashboard/students');
        return { message: 'Selected students deleted.' };
    } catch (e) {
        return { error: 'Batch deletion failed.' };
    }
}

export async function importUsers(data: any[], role: 'student' | 'employee'): Promise<{message?: string; error?: string}> {
    return { message: "Import functionality cleared" };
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
        const usersSnapshot = await getDocs(collection(firestore, 'users'));
        return usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserData));
    } catch (e) {
        return [];
    }
}

export async function getAdminUser(): Promise<UserData | null> {
    try {
        const q = query(collection(firestore, 'users'), where('roles', 'array-contains', 'admin'), limit(1));
        const snap = await getDocs(q);
        return snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() } as UserData;
    } catch (e) {
        return null;
    }
}


export async function logout() {
  redirect('/');
}

export async function deleteGeneralUser(userId: string): Promise<{ message?: string; error?: string }> {
    const admin = initializeAdminApp();
    try {
        const userRef = admin.firestore().collection('users').doc(userId);
        const userSnap = await userRef.get();
        if (!userSnap.exists) return { error: 'User not found.' };
        const userData = userSnap.data()!;
        const uids = userData.authUids || [userId];
        for (const uid of uids) { try { await admin.auth().deleteUser(uid); } catch(e) {} }
        await userRef.delete();
        revalidatePath('/admin/dashboard/users');
        return { message: 'User deleted.' };
    } catch (e) {
        return { error: 'Delete failed.' };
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

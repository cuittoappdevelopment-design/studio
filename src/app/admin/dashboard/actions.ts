

'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, orderBy, limit, writeBatch, deleteField, doc, deleteDoc, getDoc, arrayUnion } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { getCourses } from './courses/actions';
import { getClasses } from './classes/actions';
import { isBefore, isAfter, parseISO, endOfDay } from 'date-fns';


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
});

export type UserState = {
    message?: string | null;
    error?: string | null;
    userId?: string | null;
};

export async function addUser(prevState: UserState, formData: FormData): Promise<UserState> {
    const validatedFields = userSchema.safeParse({
        ...Object.fromEntries(formData.entries()),
        isInstructor: formData.get('isInstructor') === 'on',
        isManager: formData.get('isManager') === 'on',
        isTrainingManager: formData.get('isTrainingManager') === 'on',
        isClerk: formData.get('isClerk') === 'on',
    });

    if (!validatedFields.success) {
        return {
            error: 'Invalid user data. Please check your input and try again.',
        };
    }

    const { firstName, surname, email, password, role, identityNumber, payrollNumber, isInstructor, address, cellNumber, idPhotoDataUri, psiraNumber, isManager, isTrainingManager, isClerk } = validatedFields.data;
    const name = `${firstName} ${surname}`;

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
                const prefix = `Stu${year}`;
                const studentsQuery = query(collection(firestore, 'users'), where('studentNumber', '>=', `${prefix}0000`), where('studentNumber', '<', `Stu${year + 1}0000`), orderBy('studentNumber', 'desc'), limit(1));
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
                newNumber = newStudentNumber;
            } else if (role === 'employee') {
                const year = new Date().getFullYear();
                const prefix = `Emp${year}`;
                const employeesQuery = query(collection(firestore, 'users'), where('employeeNumber', '>=', `${prefix}0000`), where('employeeNumber', '<', `Emp${year + 1}0000`), orderBy('employeeNumber', 'desc'), limit(1));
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
                idPhotoDataUri: idPhotoDataUri || '',
            };

            let newNumber;
            if (role === 'student') {
                const year = new Date().getFullYear();
                const prefix = `Stu${year}`;
                const studentsQuery = query(collection(firestore, 'users'), where('studentNumber', '>=', `${prefix}0000`), where('studentNumber', '<', `Stu${year + 1}0000`), orderBy('studentNumber', 'desc'), limit(1));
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
                const prefix = `Emp${year}`;
                const employeesQuery = query(collection(firestore, 'users'), where('employeeNumber', '>=', `${prefix}0000`), where('employeeNumber', '<', `Emp${year + 1}0000`), orderBy('employeeNumber', 'desc'), limit(1));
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
                userData.psiraNumber = psiraNumber;
                userData.isInstructor = isInstructor ?? false;
                userData.isManager = isManager ?? false;
                userData.isTrainingManager = isTrainingManager ?? false;
                userData.isClerk = isClerk ?? false;
                newNumber = newEmployeeNumber;
            }

            await addDoc(usersRef, userData);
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
        const prefix = `Stu${year}`;
        const studentsQuery = query(collection(firestore, 'users'), where('studentNumber', '>=', `${prefix}0000`), where('studentNumber', '<', `Stu${year + 1}0000`), orderBy('studentNumber', 'desc'), limit(1));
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

        return { message: `Successfully added student role to ${userData.name}. Please complete their student details.`, userId: userId };
    } catch (e) {
        console.error('Error adding student role:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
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
  isManager?: boolean;
  isTrainingManager?: boolean;
  isClerk?: boolean;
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
                isManager: data.isManager,
                isTrainingManager: data.isTrainingManager,
                isClerk: data.isClerk,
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
            isManager: data.isManager,
            isTrainingManager: data.isTrainingManager,
            isClerk: data.isClerk,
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

export type DataClearState = {
  message?: string | null;
  error?: string | null;
};

export async function clearStudentAndEmployeeData(prevState: DataClearState, formData: FormData): Promise<DataClearState> {
    try {
        const usersRef = collection(firestore, 'users');
        const querySnapshot = await getDocs(usersRef);

        const batch = writeBatch(firestore);

        for (const doc of querySnapshot.docs) {
            const userData = doc.data();
            const roles: string[] = userData.roles || [];

            const isAdmin = roles.includes('admin');
            
            if (isAdmin) {
                // User is an admin. Remove student/employee roles but keep the user.
                const newRoles = roles.filter(role => role === 'admin' || role === 'user');
                if (newRoles.length < roles.length) { // Only update if there were changes
                    const updateData: any = { roles: newRoles };
                    if (userData.studentNumber) {
                        updateData.studentNumber = deleteField();
                    }
                    if (userData.employeeNumber) {
                        updateData.employeeNumber = deleteField();
                    }
                    batch.update(doc.ref, updateData);
                }
            } else {
                // User is not an admin. Delete them if they are a student or employee.
                if (roles.includes('student') || roles.includes('employee')) {
                    batch.delete(doc.ref);
                }
            }
        }

        await batch.commit();

        revalidatePath('/admin/dashboard/users');
        revalidatePath('/admin/dashboard/students');
        revalidatePath('/admin/dashboard/employees');
        
        return { message: 'Student and employee data cleared. Admin users were preserved.' };
    } catch (e) {
        console.error('Error clearing data: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while clearing data.' };
    }
}

export async function clearGeneralUsers(prevState: DataClearState, formData: FormData): Promise<DataClearState> {
    try {
        const usersRef = collection(firestore, 'users');
        const querySnapshot = await getDocs(usersRef);

        const batch = writeBatch(firestore);
        let usersDeleted = 0;

        for (const doc of querySnapshot.docs) {
            const userData = doc.data();
            const roles: string[] = userData.roles || [];

            // A "general user" has the 'user' role but is NOT an admin, student, or employee.
            const isGeneralUser = roles.length === 1 && roles.includes('user');
            
            if (isGeneralUser) {
                batch.delete(doc.ref);
                usersDeleted++;
            }
        }

        if (usersDeleted === 0) {
            return { message: 'No general users found to clear.' };
        }

        await batch.commit();

        revalidatePath('/admin/dashboard/users');
        
        return { message: `Successfully cleared ${usersDeleted} general user(s).` };
    } catch (e) {
        console.error('Error clearing general users: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while clearing general users.' };
    }
}

export type UserDeleteState = {
    message?: string | null;
    error?: string | null;
};

export async function deleteGeneralUser(userId: string): Promise<UserDeleteState> {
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
        const roles: string[] = userData.roles || [];

        const isGeneralUser = roles.length === 1 && roles.includes('user');
        
        if (!isGeneralUser) {
            return { error: 'This action can only delete general users. This user has other roles.' };
        }

        await deleteDoc(userRef);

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


export async function clearFinanceData(prevState: DataClearState, formData: FormData): Promise<DataClearState> {
    try {
        const paymentsRef = collection(firestore, 'payments');
        const querySnapshot = await getDocs(paymentsRef);

        if (querySnapshot.empty) {
            return { message: 'There is no financial data to clear.' };
        }

        const batch = writeBatch(firestore);

        querySnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });

        await batch.commit();

        revalidatePath('/admin/dashboard/finance');
        
        return { message: 'All payment and allocation history has been cleared successfully.' };
    } catch (e) {
        console.error('Error clearing finance data: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while clearing financial data.' };
    }
}

export async function clearClassData(prevState: DataClearState, formData: FormData): Promise<DataClearState> {
    try {
        const classesRef = collection(firestore, 'classes');
        const classesSnapshot = await getDocs(classesRef);

        const classResultsRef = collection(firestore, 'classResults');
        const classResultsSnapshot = await getDocs(classResultsRef);

        if (classesSnapshot.empty && classResultsSnapshot.empty) {
            return { message: 'There is no class or result data to clear.' };
        }

        const batch = writeBatch(firestore);

        classesSnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });

        classResultsSnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });

        await batch.commit();

        revalidatePath('/admin/dashboard/classes');
        
        return { message: 'All class schedules, enrollments, and captured results have been cleared successfully.' };
    } catch (e) {
        console.error('Error clearing class data: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while clearing class data.' };
    }
}


export async function clearCourseManagementData(prevState: DataClearState, formData: FormData): Promise<DataClearState> {
    const collectionsToClear = ['courses', 'modules', 'assignments', 'coursePrices'];

    try {
        const snapshots = await Promise.all(collectionsToClear.map(coll => getDocs(collection(firestore, coll))));
        const isEmpty = snapshots.every(snapshot => snapshot.empty);
        
        if (isEmpty) {
            return { message: 'There is no course management data to clear.' };
        }
        
        const batch = writeBatch(firestore);
        
        snapshots.forEach(snapshot => {
            snapshot.forEach(doc => {
                batch.delete(doc.ref);
            });
        });

        await batch.commit();

        revalidatePath('/admin/dashboard/courses');
        revalidatePath('/admin/dashboard/modules');
        revalidatePath('/admin/dashboard/assignments');
        revalidatePath('/admin/dashboard/prices');
        
        return { message: 'All course management data (courses, modules, assignments, and prices) has been cleared successfully.' };
    } catch (e) {
        console.error('Error clearing course management data: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while clearing course data.' };
    }
}

export async function clearCompanyData(prevState: DataClearState, formData: FormData): Promise<DataClearState> {
    try {
        const companyDetailsRef = doc(firestore, 'settings', 'companyDetails');
        const docSnap = await getDoc(companyDetailsRef);

        if (!docSnap.exists()) {
            return { message: 'There is no company data to clear.' };
        }

        await deleteDoc(companyDetailsRef);

        revalidatePath('/', 'layout');
        revalidatePath('/admin/dashboard/company');
        
        return { message: 'Company details have been cleared successfully.' };
    } catch (e) {
        console.error('Error clearing company data: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while clearing company data.' };
    }
}

export type DashboardStats = {
    totalStudents: number;
    totalEmployees: number;
    totalCourses: number;
    activeClasses: number;
};

export async function getDashboardStats(): Promise<DashboardStats> {
    try {
        const [allUsers, courses, classes] = await Promise.all([
            getUsers(),
            getCourses(),
            getClasses(),
        ]);

        const totalStudents = allUsers.filter(u => u.roles.includes('student')).length;
        const totalEmployees = allUsers.filter(u => u.roles.includes('employee')).length;
        const totalCourses = courses.length;
        const activeClasses = classes.filter(c => {
            const now = new Date();
            if (!c.startDate || !c.endDate) return false;
            const start = parseISO(c.startDate);
            const end = endOfDay(parseISO(c.endDate));
            return !isBefore(now, start) && !isAfter(now, end);
        }).length;

        return {
            totalStudents,
            totalEmployees,
            totalCourses,
            activeClasses,
        };
    } catch (e) {
        console.error("Error fetching dashboard stats:", e);
        // In case of permissions error on any of the fetches, return zeros
        return {
            totalStudents: 0,
            totalEmployees: 0,
            totalCourses: 0,
            activeClasses: 0,
        };
    }
}

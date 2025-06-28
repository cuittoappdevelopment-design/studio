'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, orderBy, limit, writeBatch } from 'firebase/firestore';

const userSchema = z.object({
    name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
    email: z.string().email({ message: 'Please enter a valid email address.' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }).optional(),
    role: z.enum(['student', 'employee']),
    identityNumber: z.string().optional(),
});

export type UserState = {
    message?: string | null;
    error?: string | null;
};

export async function addUser(prevState: UserState, formData: FormData): Promise<UserState> {
    const validatedFields = userSchema.safeParse(
        Object.fromEntries(formData.entries())
    );

    if (!validatedFields.success) {
        return {
            error: 'Invalid user data. Please check your input and try again.',
        };
    }

    const { name, email, password, role, identityNumber } = validatedFields.data;
    
    if ((role === 'student' || role === 'employee') && (!identityNumber || identityNumber.trim() === '')) {
        return {
            error: `Identity number is required for ${role}s.`,
        };
    }

    try {
        const usersRef = collection(firestore, 'users');
        const q = query(usersRef, where('email', '==', email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            // User exists, so we update them by adding the new role.
            const userDoc = querySnapshot.docs[0];
            const existingUserData = userDoc.data();
            const userRoles = existingUserData.roles || [];

            if (userRoles.includes(role)) {
                return { error: `This user is already registered as a ${role}.` };
            }

            const updateData: { [key: string]: any } = {
                roles: [...userRoles, role],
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
                updateData.studentNumber = newStudentNumber;
                updateData.identityNumber = identityNumber;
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
                newNumber = newEmployeeNumber;
            }
            
            await updateDoc(userDoc.ref, updateData);
            const numberType = role === 'student' ? 'student number' : 'employee number';
            return { message: `Successfully added ${role} role to user ${email}. Their new ${numberType} is ${newNumber}.` };

        } else {
            // User does not exist, create a new one.
            if (!password) {
                return { error: 'Password is required for new users.' };
            }

            const userData: { [key: string]: any } = {
                name,
                email,
                password, // In a real app, you MUST hash the password before storing it.
                roles: [role],
                identityNumber,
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

export type UserData = {
  id: string;
  name: string;
  email: string;
  roles: Array<'admin' | 'student' | 'employee'>;
  studentNumber?: string;
  employeeNumber?: string;
  identityNumber?: string;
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
                email: data.email,
                roles: data.roles || (data.role ? [data.role] : []), // Backward compatibility
                studentNumber: data.studentNumber,
                employeeNumber: data.employeeNumber,
                identityNumber: data.identityNumber,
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

        if (querySnapshot.empty) {
            return { message: 'There are no users to clear.' };
        }

        let batch = writeBatch(firestore);
        let operations = 0;
        let usersCleared = 0;
        let rolesRemoved = 0;

        const allDocs = querySnapshot.docs;

        for (const userDoc of allDocs) {
            const userData = userDoc.data();
            const userRoles: Array<'student' | 'employee' | 'admin'> = userData.roles || [];

            const isStudent = userRoles.includes('student');
            const isEmployee = userRoles.includes('employee');

            if (!isStudent && !isEmployee) {
                continue; // Skip users who are neither
            }
            
            const isAdmin = userRoles.includes('admin');

            if (isAdmin) {
                // User is also an admin, so just remove student/employee roles and data
                const newRoles = userRoles.filter((r) => r !== 'student' && r !== 'employee');
                const updateData: { [key: string]: any } = { roles: newRoles };
                
                if ('studentNumber' in userData) updateData.studentNumber = null;
                if ('employeeNumber' in userData) updateData.employeeNumber = null;
                if ('identityNumber' in userData) updateData.identityNumber = null;

                batch.update(userDoc.ref, updateData);
                rolesRemoved++;
            } else {
                // User is not an admin, so delete the entire document
                batch.delete(userDoc.ref);
                usersCleared++;
            }

            operations++;
            if (operations >= 500) { // Firestore batch limit is 500
                await batch.commit();
                batch = writeBatch(firestore);
                operations = 0;
            }
        }

        if (operations > 0) {
            await batch.commit();
        }
        
        const messageParts = [];
        if (usersCleared > 0) {
            messageParts.push(`${usersCleared} user(s) completely removed.`);
        }
        if (rolesRemoved > 0) {
            messageParts.push(`Student/employee roles removed from ${rolesRemoved} admin user(s).`);
        }
        if (messageParts.length === 0) {
             return { message: 'No student or employee data found to clear.' };
        }

        return { message: messageParts.join(' ') };

    } catch (e) {
        console.error('Error clearing data: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return {
            error: 'An unexpected error occurred while clearing data.',
        };
    }
}

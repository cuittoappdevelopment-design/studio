'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, orderBy, limit } from 'firebase/firestore';

const userSchema = z.object({
    name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
    email: z.string().email({ message: 'Please enter a valid email address.' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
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
            return {
                error: `A user with the email ${email} already exists.`,
            };
        }
        
        const userData: { [key: string]: any } = {
            name,
            email,
            password, // In a real app, you MUST hash the password before storing it.
            role,
        };

        if (role === 'student') {
            const year = new Date().getFullYear();
            const prefix = `Stu${year}`;
            const startOfYear = `${prefix}0000`;
            const endOfYear = `Stu${year + 1}0000`;

            const studentsQuery = query(
                collection(firestore, 'users'),
                where('studentNumber', '>=', startOfYear),
                where('studentNumber', '<', endOfYear),
                orderBy('studentNumber', 'desc'),
                limit(1)
            );
            const studentsSnapshot = await getDocs(studentsQuery);

            let newStudentNumber;
            if (studentsSnapshot.empty) {
                newStudentNumber = `${prefix}0001`;
            } else {
                const lastStudentNumber = studentsSnapshot.docs[0].data().studentNumber;
                const lastSequence = parseInt(lastStudentNumber.substring(7), 10);
                newStudentNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
            }

            userData.identityNumber = identityNumber;
            userData.studentNumber = newStudentNumber;
        } else if (role === 'employee') {
            const year = new Date().getFullYear();
            const prefix = `Emp${year}`;
            const startOfYear = `${prefix}0000`;
            const endOfYear = `Emp${year + 1}0000`;

            const employeesQuery = query(
                collection(firestore, 'users'),
                where('employeeNumber', '>=', startOfYear),
                where('employeeNumber', '<', endOfYear),
                orderBy('employeeNumber', 'desc'),
                limit(1)
            );
            const employeesSnapshot = await getDocs(employeesQuery);

            let newEmployeeNumber;
            if (employeesSnapshot.empty) {
                newEmployeeNumber = `${prefix}0001`;
            } else {
                const lastEmployeeNumber = employeesSnapshot.docs[0].data().employeeNumber;
                const lastSequence = parseInt(lastEmployeeNumber.substring(7), 10);
                newEmployeeNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
            }

            userData.identityNumber = identityNumber;
            userData.employeeNumber = newEmployeeNumber;
        }

        // In a real app, you MUST hash the password before storing it.
        await addDoc(usersRef, userData);

        return {
            message: `Successfully added ${role}: ${name} (${email})`,
        };

    } catch (e) {
        console.error('Error adding user: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return {
            error: 'An unexpected error occurred while adding the user.',
        };
    }
}

export type UserData = {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'student' | 'employee';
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
                role: data.role,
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

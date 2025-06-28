'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';

const userSchema = z.object({
    name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
    email: z.string().email({ message: 'Please enter a valid email address.' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
    role: z.enum(['student', 'employee']),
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

    const { name, email, password, role } = validatedFields.data;
    
    try {
        const usersRef = collection(firestore, 'users');
        const q = query(usersRef, where('email', '==', email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            return {
                error: `A user with the email ${email} already exists.`,
            };
        }

        // In a real app, you MUST hash the password before storing it.
        await addDoc(usersRef, {
            name,
            email,
            password, // Storing plain text passwords is a major security risk.
            role,
        });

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

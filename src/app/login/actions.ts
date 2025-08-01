
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { logAction } from '@/lib/logger';

const LoginSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

export type State = {
  errors?: {
    email?: string[];
    password?: string[];
  };
  message?: string | null;
  user?: { email: string; name: string; } | null;
};

export async function login(prevState: State, formData: FormData): Promise<State> {
  const validatedFields = LoginSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid credentials. Please check your input and try again.',
    };
  }

  const { email, password } = validatedFields.data;

  try {
    const usersRef = collection(firestore, 'users');
    const q = query(usersRef, where('email', '==', email));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return {
        message: 'Invalid credentials. Please check your input and try again.',
      };
    }
    
    const userDoc = querySnapshot.docs[0];
    const user = userDoc.data();

    // This is an insecure way to check passwords. In a real app, you must hash passwords.
    if (user.password !== password) {
        return {
            message: 'Invalid credentials. Please check your input and try again.',
        };
    }

    const userRoles = user.roles || (user.role ? [user.role] : []);
    // Check if the user is a student or a general user
    if (!userRoles.includes('student') && !userRoles.includes('user')) {
        return {
            message: 'Access denied. This login is for registered users and students only.',
        }
    }

    await logAction({
        action: 'user_login',
        user: { id: userDoc.id, email: user.email, name: user.name },
        details: `User logged in.`,
    });

    // On success, return the user object to the client
    return { user: { email: user.email, name: user.name }};

  } catch (error) {
    console.error("Error during login: ", error);
    if (error instanceof Error && (error.message.includes('permission-denied') || error.message.includes('insufficient permissions'))) {
      return { message: 'Database permission denied. Please check your Firestore security rules.' };
    }
    return {
      message: 'An unexpected error occurred. Please try again.'
    }
  }
}

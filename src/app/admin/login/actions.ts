'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

const LoginSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
  role: z.enum(['admin', 'supervisor', 'admin_clerk'], {
    required_error: 'Please select a role.',
  }),
});

export type State = {
  errors?: {
    email?: string[];
    password?: string[];
    role?: string[];
  };
  message?: string | null;
  user?: { email: string; name: string; role: string; } | null;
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
  
  const { email, password, role } = validatedFields.data;

  try {
    const usersRef = collection(firestore, 'users');
    // Make the query more specific to be allowed by security rules
    const q = query(
        usersRef, 
        where('email', '==', email), 
        where('roles', 'array-contains', role)
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return {
        message: 'Invalid credentials or role. Please check your input and try again.',
      };
    }

    const user = querySnapshot.docs[0].data();
    
    // This is an insecure way to check passwords. In a real app, you must hash passwords.
    if (user.password !== password) {
       return {
        message: 'Invalid credentials or role. Please check your input and try again.',
      };
    }
    
    // The query already verified the user has the role.

    // On success, return user info to client to store and redirect
    return { user: { email: user.email, name: user.name, role: role } };

  } catch (error) {
    console.error("Error during admin login: ", error);
    if (error instanceof Error && (error.message.includes('permission-denied') || error.message.includes('insufficient permissions'))) {
      return { message: 'Database permission denied. Please check your Firestore security rules.' };
    }
    return {
      message: 'An unexpected error occurred. Please try again.'
    }
  }
}

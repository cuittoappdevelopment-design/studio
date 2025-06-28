'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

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

    const user = querySnapshot.docs[0].data();
    
    // This is an insecure way to check passwords. In a real app, you must hash passwords.
    if (user.password !== password) {
       return {
        message: 'Invalid credentials. Please check your input and try again.',
      };
    }
    
    // For this prototype, either 'admin' or 'employee' can access the admin dashboard.
    // In a real app, you might have more granular roles and permissions.
    // For an 'admin' user, you might need to add one manually to your Firestore database.
    if (user.role !== 'admin' && user.role !== 'employee') {
      return {
        message: 'Access denied. You do not have permission to access the admin panel.',
      };
    }

  } catch (error) {
    console.error("Error during admin login: ", error);
    if (error instanceof Error && (error.message.includes('permission-denied') || error.message.includes('insufficient permissions'))) {
      return { message: 'Database permission denied. Please check your Firestore security rules.' };
    }
    return {
      message: 'An unexpected error occurred. Please try again.'
    }
  }
  
  redirect('/admin/dashboard');
}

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
    // In a real app, you would query by email only and then securely compare
    // a hashed version of the provided password with the stored hash.
    const q = query(usersRef, where('email', '==', email), where('password', '==', password));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return {
        message: 'Invalid credentials. Please check your input and try again.',
      };
    }
    
    // Check if the user is a student
    const user = querySnapshot.docs[0].data();
    if (user.role !== 'student') {
        return {
            message: 'Access denied. This login is for students only.',
        }
    }

  } catch (error) {
    console.error("Error during login: ", error);
    return {
      message: 'An unexpected error occurred. Please try again.'
    }
  }

  redirect('/dashboard');
}

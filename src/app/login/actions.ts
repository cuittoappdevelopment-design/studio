
'use server';

import { z } from 'zod';
import { auth, firestore } from '@/lib/firebase';
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from 'firebase/firestore';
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
  user?: { uid: string; email: string | null; name: string, roles: string[] } | null;
  emailNotVerified?: boolean;
  emailForVerification?: string;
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
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    if (!firebaseUser.emailVerified) {
        return { 
            message: "Please verify your email address before logging in.",
            emailNotVerified: true,
            emailForVerification: email,
        };
    }

    const userDocRef = doc(firestore, 'users', firebaseUser.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (!userDocSnap.exists()) {
        return { message: 'User data not found. Please contact support.' };
    }

    const userData = userDocSnap.data();
    const userRoles: string[] = userData.roles || [];

    if (!userRoles.includes('student') && !userRoles.includes('user')) {
        return {
            message: 'Access denied. This login is for registered users and students only.',
        }
    }

    await logAction({
        action: 'user_login',
        user: { id: firebaseUser.uid, email: userData.email, name: userData.name },
        details: `User logged in.`,
    });

    return { user: { uid: firebaseUser.uid, email: firebaseUser.email, name: userData.name, roles: userRoles }};

  } catch (error: any) {
    console.error("Error during login: ", error.code);
     if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
       return { message: 'Invalid credentials. Please check your input and try again.' };
    }
    return {
      message: 'An unexpected error occurred. Please try again.'
    }
  }
}


'use server';

import { z } from 'zod';
import { firestore, auth } from '@/lib/firebase';
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from 'firebase/firestore';
import { logAction } from '@/lib/logger';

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
  user?: { uid: string; email: string | null; name: string; role: string; } | null;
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
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    const userDocRef = doc(firestore, 'users', firebaseUser.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (!userDocSnap.exists()) {
        return { message: 'User data not found in database.' };
    }
    
    const userData = userDocSnap.data();
    const userRoles: string[] = userData.roles || [];
    
    if (!userRoles.includes(role)) {
         return {
            message: 'Access denied. You do not have the required permissions for this role.',
        };
    }

    await logAction({
      action: 'user_login',
      user: { id: firebaseUser.uid, email: userData.email, name: userData.name },
      details: `Admin user logged in with role: ${role}.`,
    });

    return { user: { uid: firebaseUser.uid, email: firebaseUser.email, name: userData.name, role: role } };

  } catch (error: any) {
    console.error("Error during admin login: ", error.code);
    if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
       return { message: 'Invalid credentials or role. Please check your input and try again.' };
    }
    return {
      message: 'An unexpected error occurred. Please try again.'
    }
  }
}

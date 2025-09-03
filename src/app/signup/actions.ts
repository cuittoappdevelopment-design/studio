
'use server';

import { z } from 'zod';
import { firestore, auth } from '@/lib/firebase';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { collection, query, where, getDocs, addDoc, orderBy, limit, doc, setDoc } from 'firebase/firestore';

const SignupSchema = z.object({
  firstName: z.string().min(2, { message: 'First name must be at least 2 characters.' }),
  surname: z.string().min(2, { message: 'Surname must be at least 2 characters.' }),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

export type State = {
  errors?: {
    firstName?: string[];
    surname?: string[];
    email?: string[];
    password?: string[];
  };
  message?: string | null;
  success?: boolean;
};

export async function signup(prevState: State, formData: FormData): Promise<State> {
  const validatedFields = SignupSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid details. Please check your input and try again.',
    };
  }
  
  const { firstName, surname, email, password } = validatedFields.data;
  const name = `${firstName} ${surname}`;
  let isNewUserAdmin = false;

  try {
    const usersRef = collection(firestore, 'users');
    const q = query(usersRef, where('email', '==', email));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      return {
        message: 'An account with this email already exists.',
      };
    }

    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    
    // Send verification email
    await sendEmailVerification(firebaseUser);
    
    const userRoles: string[] = [];
    const userData: { [key: string]: any } = {
        name,
        firstName,
        surname,
        email,
    };

    userRoles.push('user');
    
    const adminQuery = query(usersRef, where('roles', 'array-contains', 'admin'));
    const adminSnapshot = await getDocs(adminQuery);

    if (adminSnapshot.empty) {
      userRoles.push('admin', 'employee');
      isNewUserAdmin = true;
      // Employee Number Logic...
      const year = new Date().getFullYear();
      const empPrefix = `emp${year}`;
      const employeesQuery = query(collection(firestore, 'users'), where('employeeNumber', '>=', `${empPrefix}0000`), where('employeeNumber', '<', `emp${year + 1}0000`), orderBy('employeeNumber', 'desc'), limit(1));
      const employeesSnapshot = await getDocs(employeesQuery);
      userData.employeeNumber = `${empPrefix}${(employeesSnapshot.empty ? 1 : parseInt(employeesSnapshot.docs[0].data().employeeNumber.substring(7), 10) + 1).toString().padStart(4, '0')}`;
    } else {
        // User Number Logic...
        const year = new Date().getFullYear();
        const prefix = `usr${year}`;
        const usersQuery = query(collection(firestore, 'users'), where('userNumber', '>=', `${prefix}0000`), where('userNumber', '<', `usr${year + 1}0000`), orderBy('userNumber', 'desc'), limit(1));
        const usersSnapshot = await getDocs(usersQuery);
        userData.userNumber = `${prefix}${(usersSnapshot.empty ? 1 : parseInt(usersSnapshot.docs[0].data().userNumber.substring(7), 10) + 1).toString().padStart(4, '0')}`;
    }

    userData.roles = userRoles;
    userData.createdAt = new Date().toISOString();
    
    // Use the UID from Auth as the document ID in Firestore
    await setDoc(doc(firestore, "users", firebaseUser.uid), userData);

    return { 
        success: true,
        message: 'Account created! Please check your email to verify your address.'
    };

  } catch (error: any) {
    console.error('Error during signup:', error);
    if (error.code === 'auth/email-already-in-use') {
        return { message: 'An account with this email already exists.' };
    }
     if (error.code === 'permission-denied') {
      return {
        message: 'Signup failed: Could not create user profile. Please check Firestore security rules for user creation.'
      };
    }
    return {
      message: 'An unexpected error occurred. Please try again.'
    }
  }
}

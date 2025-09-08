
'use server';

import { z } from 'zod';
import { firestore, auth } from '@/lib/firebase';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { collection, query, where, getDocs, addDoc, orderBy, limit, doc, setDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { logAction } from '@/lib/logger';

const SignupSchema = z.object({
  firstName: z.string().min(2, { message: 'First name must be at least 2 characters.' }),
  surname: z.string().min(2, { message: 'Surname must be at least 2 characters.' }),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
  studentNumber: z.string().optional(),
  authCode: z.string().optional(),
}).refine(data => !data.studentNumber || data.authCode, {
    message: "Authentication Code is required when a Student Number is provided.",
    path: ["authCode"],
});


export type State = {
  errors?: {
    firstName?: string[];
    surname?: string[];
    email?: string[];
    password?: string[];
    studentNumber?: string[];
    authCode?: string[];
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
  
  const { firstName, surname, email, password, studentNumber, authCode } = validatedFields.data;
  const name = `${firstName} ${surname}`;
  let isNewUserAdmin = false;

  try {
    const usersRef = collection(firestore, 'users');
    
    // Check if email is already in use in Firebase Auth and Firestore
    const emailQuery = query(usersRef, where('email', '==', email));
    const emailSnapshot = await getDocs(emailQuery);

    if (!emailSnapshot.empty) {
      return {
        message: 'An account with this email already exists.',
      };
    }
    
    // If student number is provided, try to find an existing student
    if (studentNumber && authCode) {
      const studentQuery = query(usersRef, where('studentNumber', '==', studentNumber));
      const studentSnapshot = await getDocs(studentQuery);
      
      if (studentSnapshot.empty) {
         return {
            errors: { studentNumber: ['No student found with this number. Please check the number or sign up without it.'] },
            message: 'Could not find an existing student with that number.',
         };
      }

      const studentDoc = studentSnapshot.docs[0];
      const studentData = studentDoc.data();

      if (studentData.authCode !== authCode) {
        return {
            errors: { authCode: ['The authentication code is incorrect.'] },
            message: 'Invalid authentication code.',
        };
      }

      // If codes match, link the new account
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      await sendEmailVerification(firebaseUser);
      
      // Link the new auth UID to the existing Firestore document AND update the primary email
      await updateDoc(studentDoc.ref, {
        authUids: arrayUnion(firebaseUser.uid),
        email: email
      });
      
      await logAction({
        action: 'user_signup',
        user: { id: firebaseUser.uid, email: email, name: name },
        details: `Existing student ${studentData.name} linked new account.`,
      });
      
      return {
        success: true,
        message: 'Account created! Your new login has been linked to your existing student profile. Please check your email to verify your address.'
      };
    }

    // --- Standard signup flow for a completely new user ---
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    
    await sendEmailVerification(firebaseUser);
    
    const userRoles: string[] = ['user'];
    const userData: { [key: string]: any } = {
        name,
        firstName,
        surname,
        email,
        authUids: [firebaseUser.uid], // Start the array with the first UID
    };

    const adminQuery = query(usersRef, where('roles', 'array-contains', 'admin'));
    const adminSnapshot = await getDocs(adminQuery);

    if (adminSnapshot.empty) {
      userRoles.push('admin', 'employee');
      isNewUserAdmin = true;
      const year = new Date().getFullYear();
      const empPrefix = `emp${year}`;
      const employeesQuery = query(collection(firestore, 'users'), where('employeeNumber', '>=', `${empPrefix}0000`), where('employeeNumber', '<', `emp${year + 1}0000`), orderBy('employeeNumber', 'desc'), limit(1));
      const employeesSnapshot = await getDocs(employeesQuery);
      userData.employeeNumber = `${empPrefix}${(employeesSnapshot.empty ? 1 : parseInt(employeesSnapshot.docs[0].data().employeeNumber.substring(7), 10) + 1).toString().padStart(4, '0')}`;
    } else {
        const year = new Date().getFullYear();
        const prefix = `usr${year}`;
        const usersQuery = query(collection(firestore, 'users'), where('userNumber', '>=', `${prefix}0000`), where('userNumber', '<', `usr${year + 1}0000`), orderBy('userNumber', 'desc'), limit(1));
        const usersSnapshot = await getDocs(usersQuery);
        userData.userNumber = `${prefix}${(usersSnapshot.empty ? 1 : parseInt(usersSnapshot.docs[0].data().userNumber.substring(7), 10) + 1).toString().padStart(4, '0')}`;
    }

    userData.roles = userRoles;
    userData.createdAt = new Date().toISOString();
    
    await setDoc(doc(firestore, "users", firebaseUser.uid), userData);

    await logAction({
        action: 'user_signup',
        user: { id: firebaseUser.uid, email: email, name: name },
        details: `New user signed up. ${isNewUserAdmin ? 'First user, assigned admin role.' : ''}`,
    });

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

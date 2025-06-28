'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, orderBy, limit } from 'firebase/firestore';

const SignupSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
  identityNumber: z.string().min(1, { message: 'Identity number cannot be empty.' }),
});

export type State = {
  errors?: {
    name?: string[];
    email?: string[];
    password?: string[];
    identityNumber?: string[];
  };
  message?: string | null;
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
  
  const { name, email, password, identityNumber } = validatedFields.data;
  let userRoles = ['student'];

  try {
    const usersRef = collection(firestore, 'users');
    const q = query(usersRef, where('email', '==', email));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      return {
        message: 'An account with this email already exists.',
      };
    }

    // Check if an admin user already exists. If not, make this user an admin.
    const adminQuery = query(usersRef, where('roles', 'array-contains', 'admin'));
    const adminSnapshot = await getDocs(adminQuery);

    if (adminSnapshot.empty) {
      userRoles = ['admin'];
    }
    
    const userData: { [key: string]: any } = {
        name,
        email,
        password, // Again, this is insecure. Use a library like bcrypt.
        roles: userRoles,
        identityNumber,
    };

    if (userRoles.includes('student')) {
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
        
        userData.studentNumber = newStudentNumber;
    }


    // In a real app, you MUST hash the password before storing it.
    // Storing plain text passwords is a major security risk.
    await addDoc(usersRef, userData);

  } catch (error) {
    console.error('Error during signup:', error);
    if (error instanceof Error && (error.message.includes('permission-denied') || error.message.includes('insufficient permissions'))) {
      return { message: 'Database permission denied. Please check your Firestore security rules.' };
    }
    return {
      message: 'An unexpected error occurred. Please try again.'
    }
  }
  
  if (userRoles.includes('admin')) {
    redirect('/admin/dashboard');
  } else {
    redirect('/dashboard');
  }
}

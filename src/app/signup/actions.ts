'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, orderBy, limit } from 'firebase/firestore';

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
  user?: { email: string; name: string; isAdmin: boolean } | null;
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
    
    const userRoles: string[] = [];
    const userData: { [key: string]: any } = {
        name,
        firstName,
        surname,
        email,
        password, // Again, this is insecure. Use a library like bcrypt.
    };

    // All signups are general users
    userRoles.push('user');
    
    // Check if an admin user already exists. If not, make this user an admin and an employee.
    const adminQuery = query(usersRef, where('roles', 'array-contains', 'admin'));
    const adminSnapshot = await getDocs(adminQuery);

    if (adminSnapshot.empty) {
      userRoles.push('admin');
      userRoles.push('employee');
      isNewUserAdmin = true;

      const year = new Date().getFullYear();
      const empPrefix = `Emp${year}`;
      const employeesQuery = query(collection(firestore, 'users'), where('employeeNumber', '>=', `${empPrefix}0000`), where('employeeNumber', '<', `Emp${year + 1}0000`), orderBy('employeeNumber', 'desc'), limit(1));
      const employeesSnapshot = await getDocs(employeesQuery);
      let newEmployeeNumber;
      if (employeesSnapshot.empty) {
          newEmployeeNumber = `${empPrefix}0001`;
      } else {
          const lastEmployeeNumber = employeesSnapshot.docs[0].data().employeeNumber;
          const lastSequence = parseInt(lastEmployeeNumber.substring(7), 10);
          newEmployeeNumber = `${empPrefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
      }
      userData.employeeNumber = newEmployeeNumber;
    } else {
        // This is a regular user signup. Generate a user number.
        const year = new Date().getFullYear();
        const prefix = `Usr${year}`;
        const usersQuery = query(collection(firestore, 'users'), where('userNumber', '>=', `${prefix}0000`), where('userNumber', '<', `Usr${year + 1}0000`), orderBy('userNumber', 'desc'), limit(1));
        const usersSnapshot = await getDocs(usersQuery);
        let newUserNumber;
        if (usersSnapshot.empty) {
            newUserNumber = `${prefix}0001`;
        } else {
            const lastUserNumber = usersSnapshot.docs[0].data().userNumber;
            const lastSequence = parseInt(lastUserNumber.substring(7), 10);
            newUserNumber = `${prefix}${(lastSequence + 1).toString().padStart(4, '0')}`;
        }
        userData.userNumber = newUserNumber;
    }

    userData.roles = userRoles;
    
    // In a real app, you MUST hash the password before storing it.
    await addDoc(usersRef, userData);

    return { user: { email, name, isAdmin: isNewUserAdmin } };

  } catch (error) {
    console.error('Error during signup:', error);
    if (error instanceof Error && (error.message.includes('permission-denied') || error.message.includes('insufficient permissions'))) {
      return { message: 'Database permission denied. Please check your Firestore security rules.' };
    }
    return {
      message: 'An unexpected error occurred. Please try again.'
    }
  }
}

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

const ResetSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
});

export type State = {
  errors?: {
    email?: string[];
  };
  message?: string | null;
};

export async function requestPasswordReset(prevState: State, formData: FormData): Promise<State> {
  const validatedFields = ResetSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid email address provided.',
    };
  }
  
  const { email } = validatedFields.data;

  try {
    const usersRef = collection(firestore, 'users');
    const q = query(usersRef, where('email', '==', email));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      // In a real application, you would generate a unique, secure token,
      // store it with a timestamp against the user document, and then
      // use an email service to send a reset link containing this token.
      // e.g., sendEmail(email, `https://yourapp.com/reset-password?token=${token}`);
      console.log(`Password reset requested for existing user: ${email}`);
    } else {
      console.log(`Password reset requested for non-existent user: ${email}`);
    }
  } catch (error) {
     console.error("Error during password reset request: ", error);
     // We still return a success message to the user to not leak information.
  }
  
  // For security reasons, always return a generic success message
  // to prevent attackers from discovering which email addresses are registered.
  return { 
    message: 'If an account with that email exists, a password reset link has been sent.' 
  };
}

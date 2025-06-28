'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';

const userSchema = z.object({
    name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
    email: z.string().email({ message: 'Please enter a valid email address.' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
    role: z.enum(['student', 'employee']),
});

export type UserState = {
    message?: string | null;
    error?: string | null;
};

export async function addUser(prevState: UserState, formData: FormData): Promise<UserState> {
    const validatedFields = userSchema.safeParse(
        Object.fromEntries(formData.entries())
    );

    if (!validatedFields.success) {
        return {
            error: 'Invalid user data. Please check your input and try again.',
        };
    }

    const { name, email, role } = validatedFields.data;
    
    // In a real app, you'd save this to a database.
    console.log(`Adding new ${role}:`, { name, email });
    
    // This is just a simulation
    return {
        message: `Successfully added ${role}: ${name} (${email})`,
    };
}


export async function logout() {
  // In a real app, you'd invalidate the user's session.
  redirect('/');
}

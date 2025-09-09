
'use server';

import { z } from 'zod';

const ContactSchema = z.object({
  firstName: z.string().min(1, 'First name is required.'),
  lastName: z.string().min(1, 'Last name is required.'),
  email: z.string().email('Please enter a valid email address.'),
  message: z.string().min(1, 'Message cannot be empty.'),
});

export type ContactState = {
  message?: string | null;
  error?: string | null;
};

export async function sendContactMessage(prevState: ContactState, formData: FormData): Promise<ContactState> {
  const validatedFields = ContactSchema.safeParse({
    firstName: formData.get('first-name'),
    lastName: formData.get('last-name'),
    email: formData.get('email'),
    message: formData.get('message'),
  });

  if (!validatedFields.success) {
    return { error: 'Invalid data. Please check your input.' };
  }

  // In a real application, you would integrate an email sending service here
  // like Nodemailer, Resend, or SendGrid.
  // For this example, we will just simulate a successful submission.
  console.log('Received contact form submission:');
  console.log(validatedFields.data);

  return { message: 'Thank you for your message! It has been logged to the console.' };
}


'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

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

  try {
    // 1. Save the message to Firestore
    await addDoc(collection(firestore, 'contactMessages'), {
      ...validatedFields.data,
      createdAt: serverTimestamp(),
      read: false,
    });
    
    // 2. Send an automated email response (placeholder)
    // In a real application, you would integrate an email service here.
    // For example, using a service like Resend:
    //
    // import { Resend } from 'resend';
    // const resend = new Resend(process.env.RESEND_API_KEY);
    //
    // await resend.emails.send({
    //   from: 'Your App <no-reply@yourdomain.com>',
    //   to: validatedFields.data.email,
    //   subject: 'Thank you for your message!',
    //   html: `<p>Hi ${validatedFields.data.firstName},</p><p>We have received your message and will get back to you shortly.</p>`,
    // });

    return { message: 'Thank you for your message! We have received it and will get back to you shortly.' };
  } catch (e) {
    console.error("Error saving contact message:", e);
    return { error: "We're sorry, but there was an error sending your message. Please try again later." };
  }
}

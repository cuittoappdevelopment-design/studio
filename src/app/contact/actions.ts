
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
    const { firstName, lastName, email, message } = validatedFields.data;
    const guestId = `guest_${email}`;
    
    // 1. Save the message to Firestore in a new thread structure
    await addDoc(collection(firestore, 'contactMessages'), {
      participantIds: [guestId, 'admin'],
      participantNames: {
        [guestId]: `${firstName} ${lastName}`,
        'admin': 'Admin Support',
      },
      subject: `Inquiry from ${firstName} ${lastName}`,
      messages: [
        {
          senderId: guestId,
          senderName: `${firstName} ${lastName}`,
          text: message,
          createdAt: new Date().toISOString(),
        }
      ],
      createdAt: serverTimestamp(),
      lastReplyAt: serverTimestamp(),
      isRead: false,
    });
    
    // 2. Placeholder for sending an email response
    // In a real app, integrate an email service here.
    // console.log(`An email should be sent to ${email} confirming their message was received.`);

    return { message: 'Thank you for your message! We have received it and will get back to you shortly.' };
  } catch (e) {
    console.error("Error saving contact message:", e);
    return { error: "We're sorry, but there was an error sending your message. Please try again later." };
  }
}

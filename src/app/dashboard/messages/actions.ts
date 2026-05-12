'use server';

import { z } from 'zod';
import { getAdminDb } from '@/lib/firebase-admin';
import * as admin from 'firebase-admin';
import { revalidatePath } from 'next/cache';

export type Message = {
    senderId: string;
    senderName: string;
    text: string;
    createdAt: string;
};

export type MessageThread = {
  id: string;
  participantIds: string[];
  participantNames: { [key: string]: string };
  subject: string;
  messages: Message[];
  createdAt: string;
  isRead: boolean;
  lastReplyAt: string;
};

export async function getMessageThreadsForUser(userId: string): Promise<MessageThread[]> {
  try {
    const db = await getAdminDb();
    const threadsSnapshot = await db.collection('contactMessages')
      .where('participantIds', 'array-contains', userId)
      .get();

    const threads = threadsSnapshot.docs.map(doc => {
      const data = doc.data();
      const createdAt = data.createdAt instanceof admin.firestore.Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
      const lastReplyAt = data.lastReplyAt instanceof admin.firestore.Timestamp ? data.lastReplyAt.toDate().toISOString() : new Date().toISOString();
      return {
        id: doc.id,
        ...data,
        createdAt,
        lastReplyAt,
      } as MessageThread;
    });

    threads.sort((a, b) => new Date(b.lastReplyAt).getTime() - new Date(a.lastReplyAt).getTime());
    
    return threads;

  } catch (e) {
    console.error('Error fetching message threads for user:', e);
    return [];
  }
}

export async function getMessageThreadById(threadId: string, userId: string): Promise<MessageThread | null> {
    try {
        const db = await getAdminDb();
        const threadDoc = await db.collection('contactMessages').doc(threadId).get();

        if (!threadDoc.exists || !threadDoc.data()?.participantIds.includes(userId)) {
            return null;
        }
        
        const data = threadDoc.data()!;
        const createdAt = data.createdAt instanceof admin.firestore.Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
        const lastReplyAt = data.lastReplyAt instanceof admin.firestore.Timestamp ? data.lastReplyAt.toDate().toISOString() : new Date().toISOString();

        return {
            id: threadDoc.id,
            ...data,
            createdAt,
            lastReplyAt,
        } as MessageThread;

    } catch (e) {
        console.error('Error fetching message thread:', e);
        return null;
    }
}

const ReplySchema = z.object({
  replyText: z.string().min(1, 'Reply cannot be empty.'),
  senderId: z.string(),
  senderName: z.string(),
});

export async function addReplyToThread(threadId: string, prevState: any, formData: FormData) {
    const validatedFields = ReplySchema.safeParse({
        replyText: formData.get('replyText'),
        senderId: formData.get('senderId'),
        senderName: formData.get('senderName'),
    });

    if (!validatedFields.success) {
        return { error: 'Invalid reply data.' };
    }

    try {
        const db = await getAdminDb();
        const threadRef = db.collection('contactMessages').doc(threadId);
        const newReply: Message = {
            senderId: validatedFields.data.senderId,
            senderName: validatedFields.data.senderName,
            text: validatedFields.data.replyText,
            createdAt: new Date().toISOString(),
        };

        await threadRef.update({
            messages: admin.firestore.FieldValue.arrayUnion(newReply),
            lastReplyAt: admin.firestore.FieldValue.serverTimestamp(),
            isRead: false,
        });

        revalidatePath(`/dashboard/messages/${threadId}`);
        revalidatePath(`/admin/dashboard/messages/${threadId}`);
        return { message: 'Reply sent successfully.' };

    } catch (e) {
        console.error("Error adding reply:", e);
        return { error: 'Failed to send reply.' };
    }
}

const NewMessageSchema = z.object({
  subject: z.string().min(1, 'Subject is required.'),
  message: z.string().min(1, 'Message is required.'),
  userId: z.string().min(1),
  userName: z.string().min(1),
});

export async function createMessageThread(prevState: any, formData: FormData) {
  const validatedFields = NewMessageSchema.safeParse(Object.fromEntries(formData.entries()));

  if (!validatedFields.success) {
    return { error: 'Invalid message data. Subject and message are required.' };
  }

  const { subject, message, userId, userName } = validatedFields.data;

  try {
    const db = await getAdminDb();
    const newThread = {
      participantIds: [userId, 'admin_support'],
      participantNames: {
        [userId]: userName,
        'admin_support': 'Admin Support',
      },
      subject: subject,
      messages: [
        {
          senderId: userId,
          senderName: userName,
          text: message,
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      lastReplyAt: admin.firestore.FieldValue.serverTimestamp(),
      isRead: false,
    };

    const docRef = await db.collection('contactMessages').add(newThread);
    
    revalidatePath('/dashboard/messages');
    return { message: 'Your message has been sent successfully.', threadId: docRef.id };
  } catch (e) {
    console.error('Error creating new message thread:', e);
    return { error: 'An unexpected error occurred while sending your message.' };
  }
}
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/lib/firebase-admin';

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

export async function getMessageThreads(): Promise<MessageThread[]> {
  try {
    const db = await getAdminDb();
    const threadsSnapshot = await db.collection('contactMessages')
      .where('participantIds', 'array-contains', 'admin_support')
      .orderBy('lastReplyAt', 'desc')
      .get();

    return threadsSnapshot.docs.map(doc => {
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
  } catch (e) {
    console.error('Error fetching contact messages:', e);
    return [];
  }
}

export async function getMessageThreadById(threadId: string): Promise<MessageThread | null> {
    try {
        const db = await getAdminDb();
        const threadDoc = await db.collection('contactMessages').doc(threadId).get();

        if (!threadDoc.exists) return null;
        
        const data = threadDoc.data()!;
        if (!data.isRead) {
            await threadDoc.ref.update({ isRead: true });
        }

        const createdAt = data.createdAt instanceof admin.firestore.Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
        const lastReplyAt = data.lastReplyAt instanceof admin.firestore.Timestamp ? data.lastReplyAt.toDate().toISOString() : new Date().toISOString();

        return { id: threadDoc.id, ...data, createdAt, lastReplyAt } as MessageThread;
    } catch (e) {
        console.error('Error fetching message thread:', e);
        return null;
    }
}

export async function deleteContactMessage(messageId: string): Promise<{ message?: string; error?: string }> {
  try {
    const db = await getAdminDb();
    await db.collection('contactMessages').doc(messageId).delete();
    revalidatePath('/admin/dashboard/messages');
    return { message: 'Message deleted successfully.' };
  } catch (e) {
    return { error: 'An unexpected error occurred while deleting message.' };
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

    if (!validatedFields.success) return { error: 'Invalid reply data.' };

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

        revalidatePath(`/admin/dashboard/messages/${threadId}`);
        revalidatePath(`/dashboard/messages/${threadId}`);
        return { message: 'Reply sent successfully.' };
    } catch (e) {
        console.error("Error adding reply:", e);
        return { error: 'Failed to send reply.' };
    }
}

const NewMessageSchema = z.object({
  subject: z.string().min(1, 'Subject is required.'),
  message: z.string().min(1, 'Message is required.'),
  studentId: z.string().min(1),
  studentName: z.string().min(1),
  adminId: z.string().min(1),
  adminName: z.string().min(1),
});

export async function createMessageThread(prevState: any, formData: FormData) {
  const validatedFields = NewMessageSchema.safeParse(Object.fromEntries(formData.entries()));

  if (!validatedFields.success) {
    return { error: 'Invalid message data. Subject and message are required.' };
  }

  const { subject, message, studentId, studentName, adminId, adminName } = validatedFields.data;

  try {
    const db = await getAdminDb();
    const newThread = {
      participantIds: [studentId, adminId, 'admin_support'],
      participantNames: {
        [studentId]: studentName,
        [adminId]: adminName,
        'admin_support': 'Admin Support',
      },
      subject: subject,
      messages: [
        {
          senderId: adminId,
          senderName: adminName,
          text: message,
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      lastReplyAt: admin.firestore.FieldValue.serverTimestamp(),
      isRead: false,
    };

    const docRef = await db.collection('contactMessages').add(newThread);
    
    revalidatePath('/admin/dashboard/messages');
    revalidatePath('/dashboard/messages');
    return { message: 'Message thread created successfully.', threadId: docRef.id };
  } catch (e) {
    console.error('Error creating new message thread:', e);
    return { error: 'An unexpected error occurred while starting the conversation.' };
  }
}

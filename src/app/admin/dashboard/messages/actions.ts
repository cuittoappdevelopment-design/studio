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
      return {
        id: doc.id,
        ...data,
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

        return { id: threadDoc.id, ...data } as MessageThread;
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
            lastReplyAt: new Date().toISOString(),
            isRead: false, 
        });

        revalidatePath(`/admin/dashboard/messages/${threadId}`);
        return { message: 'Reply sent successfully.' };
    } catch (e) {
        console.error("Error adding reply:", e);
        return { error: 'Failed to send reply.' };
    }
}

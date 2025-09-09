
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, getDocs, doc, deleteDoc, query, orderBy, Timestamp, addDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

export type Message = {
    senderId: string; // 'guest' or user ID
    senderName: string;
    text: string;
    createdAt: string;
};

export type MessageThread = {
  id: string;
  participantIds: string[]; // ['guest_<email>', 'admin'] or ['<userId>', 'admin']
  participantNames: { [key: string]: string }; // { 'guest_<email>': 'John Doe', 'admin': 'Admin' }
  subject: string;
  messages: Message[];
  createdAt: string;
  isRead: boolean;
  lastReplyAt: string;
};

export async function getMessageThreads(): Promise<MessageThread[]> {
  try {
    const threadsRef = collection(firestore, 'contactMessages');
    const q = query(threadsRef, orderBy('lastReplyAt', 'desc'));
    const threadsSnapshot = await getDocs(q);

    return threadsSnapshot.docs.map(doc => {
      const data = doc.data();
      const createdAt = data.createdAt as Timestamp;
      const lastReplyAt = data.lastReplyAt as Timestamp;
      return {
        id: doc.id,
        ...data,
        createdAt: createdAt.toDate().toISOString(),
        lastReplyAt: lastReplyAt.toDate().toISOString(),
      } as MessageThread;
    });
  } catch (e) {
    console.error('Error fetching contact messages:', e);
    return [];
  }
}

export async function getMessageThreadById(threadId: string): Promise<MessageThread | null> {
    try {
        const threadRef = doc(firestore, 'contactMessages', threadId);
        const threadSnap = await getDoc(threadRef);
        if (!threadSnap.exists()) {
            return null;
        }
        const data = threadSnap.data();
        const createdAt = data.createdAt as Timestamp;
        const lastReplyAt = data.lastReplyAt as Timestamp;

        return {
            id: threadSnap.id,
            ...data,
            createdAt: createdAt.toDate().toISOString(),
            lastReplyAt: lastReplyAt.toDate().toISOString(),
        } as MessageThread;

    } catch (e) {
        console.error('Error fetching message thread:', e);
        return null;
    }
}


export async function deleteContactMessage(messageId: string): Promise<{ message?: string; error?: string }> {
  if (!messageId) {
    return { error: 'Message ID is missing.' };
  }

  try {
    await deleteDoc(doc(firestore, 'contactMessages', messageId));
    revalidatePath('/admin/dashboard/messages');
    return { message: 'Message deleted successfully.' };
  } catch (e) {
    console.error('Error deleting message:', e);
    return { error: 'An unexpected error occurred.' };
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
        const threadRef = doc(firestore, 'contactMessages', threadId);
        const newReply: Omit<Message, 'createdAt'> = {
            senderId: validatedFields.data.senderId,
            senderName: validatedFields.data.senderName,
            text: validatedFields.data.replyText,
        };

        await updateDoc(threadRef, {
            messages: arrayUnion({ ...newReply, createdAt: new Date().toISOString() }),
            lastReplyAt: new Date().toISOString(),
            isRead: true, // Mark as read since admin is replying
        });

        revalidatePath(`/admin/dashboard/messages/${threadId}`);
        return { message: 'Reply sent successfully.' };

    } catch (e) {
        console.error("Error adding reply:", e);
        return { error: 'Failed to send reply.' };
    }
}

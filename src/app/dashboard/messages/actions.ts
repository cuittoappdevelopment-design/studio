
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, getDocs, doc, query, where, Timestamp, updateDoc, arrayUnion } from 'firebase/firestore';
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
    const threadsRef = collection(firestore, 'contactMessages');
    const q = query(threadsRef, where('participantIds', 'array-contains', userId));
    const threadsSnapshot = await getDocs(q);

    const threads = threadsSnapshot.docs.map(doc => {
      const data = doc.data();
      const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
      const lastReplyAt = data.lastReplyAt instanceof Timestamp ? data.lastReplyAt.toDate().toISOString() : new Date().toISOString();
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
        const threadRef = doc(firestore, 'contactMessages', threadId);
        const threadSnap = await getDoc(threadRef);
        if (!threadSnap.exists() || !threadSnap.data()?.participantIds.includes(userId)) {
            return null; // Not found or not a participant
        }
        
        const data = threadSnap.data();
        const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
        const lastReplyAt = data.lastReplyAt instanceof Timestamp ? data.lastReplyAt.toDate().toISOString() : new Date().toISOString();

        return {
            id: threadSnap.id,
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
        const threadRef = doc(firestore, 'contactMessages', threadId);
        const newReply: Message = {
            senderId: validatedFields.data.senderId,
            senderName: validatedFields.data.senderName,
            text: validatedFields.data.replyText,
            createdAt: new Date().toISOString(),
        };

        await updateDoc(threadRef, {
            messages: arrayUnion(newReply),
            lastReplyAt: new Date().toISOString(),
            isRead: false,
        });

        revalidatePath(`/dashboard/messages/${threadId}`);
        return { message: 'Reply sent successfully.' };

    } catch (e) {
        console.error("Error adding reply:", e);
        return { error: 'Failed to send reply.' };
    }
}

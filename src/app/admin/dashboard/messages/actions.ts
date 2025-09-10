
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, getDocs, doc, deleteDoc, query, orderBy, Timestamp, addDoc, updateDoc, arrayUnion, getDoc, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { UserData } from '../actions';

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
    const allAdminsQuery = query(collection(firestore, 'users'), where('roles', 'array-contains', 'admin'));
    const allSupervisorsQuery = query(collection(firestore, 'users'), where('roles', 'array-contains', 'supervisor'));

    const [threadsSnapshot, adminSnapshot, supervisorSnapshot] = await Promise.all([
        getDocs(query(threadsRef, orderBy('lastReplyAt', 'desc'))),
        getDocs(allAdminsQuery),
        getDocs(allSupervisorsQuery)
    ]);
    
    const adminIds = new Set(['admin_support', ...adminSnapshot.docs.map(d => d.id), ...supervisorSnapshot.docs.map(d => d.id)]);

    const threads = threadsSnapshot.docs
        .filter(doc => doc.data().participantIds.some((id: string) => adminIds.has(id)))
        .map(doc => {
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
    
    return threads;
    
  } catch (e) {
    console.error('Error fetching contact messages:', e);
    return [];
  }
}

export async function getMessageThreadById(threadId: string, userId: string): Promise<MessageThread | null> {
    try {
        const threadRef = doc(firestore, 'contactMessages', threadId);
        const threadSnap = await getDoc(threadRef);

        const allAdminsQuery = query(collection(firestore, 'users'), where('roles', 'array-contains', 'admin'));
        const adminSnapshot = await getDocs(allAdminsQuery);
        const adminIds = new Set(adminSnapshot.docs.map(d => d.id));

        const userIsAdmin = adminIds.has(userId);
        
        if (!threadSnap.exists() || (!threadSnap.data()?.participantIds.includes(userId) && !userIsAdmin)) {
            return null; // Not found or not a participant
        }
        
        const data = threadSnap.data();
        const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
        const lastReplyAt = data.lastReplyAt instanceof Timestamp ? data.lastReplyAt.toDate().toISOString() : new Date().toISOString();
        
        const isStudent = data.participantIds.includes(userId) && !adminIds.has(userId);

        if (!isStudent && data.isRead === false) {
          await updateDoc(threadRef, { isRead: true });
        }

        return {
            id: threadSnap.id,
            ...data,
            isRead: !isStudent ? true : data.isRead, // Optimistically update for admin
            createdAt,
            lastReplyAt,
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

        revalidatePath(`/admin/dashboard/messages/${threadId}`);
        revalidatePath(`/dashboard/messages/${threadId}`);
        return { message: 'Reply sent successfully.' };

    } catch (e) {
        console.error("Error adding reply:", e);
        return { error: 'Failed to send reply.' };
    }
}

const NewThreadSchema = z.object({
  subject: z.string().min(1, 'Subject is required.'),
  message: z.string().min(1, 'Message is required.'),
  studentId: z.string(),
  studentName: z.string(),
  adminId: z.string(),
  adminName: z.string(),
});

export async function createMessageThread(prevState: any, formData: FormData): Promise<{message?: string; error?: string; threadId?: string;}> {
  const validatedFields = NewThreadSchema.safeParse(Object.fromEntries(formData.entries()));

  if (!validatedFields.success) {
    return { error: 'Invalid message data.', errors: validatedFields.error.flatten().fieldErrors };
  }
  
  const { subject, message, studentId, studentName, adminId, adminName } = validatedFields.data;

  try {
    const newThread = {
      participantIds: [studentId, adminId],
      participantNames: {
        [studentId]: studentName,
        [adminId]: adminName,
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
      createdAt: new Date().toISOString(),
      lastReplyAt: new Date().toISOString(),
      isRead: false,
    };

    const docRef = await addDoc(collection(firestore, 'contactMessages'), newThread);

    revalidatePath('/admin/dashboard/messages');
    revalidatePath('/dashboard/messages');
    return { message: 'Message sent successfully.', threadId: docRef.id };
  } catch (e) {
    console.error('Error creating new message thread:', e);
    return { error: 'An unexpected error occurred.' };
  }
}

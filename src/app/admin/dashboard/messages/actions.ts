
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, getDocs, doc, deleteDoc, query, orderBy, Timestamp } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

export type ContactMessage = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  message: string;
  createdAt: string;
  read: boolean;
};

export async function getContactMessages(): Promise<ContactMessage[]> {
  try {
    const messagesRef = collection(firestore, 'contactMessages');
    const q = query(messagesRef, orderBy('createdAt', 'desc'));
    const messagesSnapshot = await getDocs(q);

    return messagesSnapshot.docs.map(doc => {
      const data = doc.data();
      const createdAt = data.createdAt as Timestamp;
      return {
        id: doc.id,
        ...data,
        createdAt: createdAt.toDate().toISOString(),
      } as ContactMessage;
    });
  } catch (e) {
    console.error('Error fetching contact messages:', e);
    return [];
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

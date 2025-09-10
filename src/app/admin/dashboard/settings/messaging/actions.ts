
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

const MessagingSettingsSchema = z.object({
  status: z.enum(['enabled', 'disabled', 'admin_only']),
});

export type MessagingSettings = z.infer<typeof MessagingSettingsSchema>;

export type MessagingSettingsState = {
  message?: string | null;
  error?: string | null;
};

export async function getMessagingSettings(): Promise<MessagingSettings> {
  const settingsRef = doc(firestore, 'settings', 'messaging');
  const docSnap = await getDoc(settingsRef);

  if (docSnap.exists() && MessagingSettingsSchema.safeParse(docSnap.data()).success) {
    return docSnap.data() as MessagingSettings;
  }
  
  // Default to 'enabled' if not set
  return { status: 'enabled' };
}

export async function updateMessagingSettings(
  prevState: MessagingSettingsState,
  formData: FormData
): Promise<MessagingSettingsState> {
  const validatedFields = MessagingSettingsSchema.safeParse({
    status: formData.get('status'),
  });

  if (!validatedFields.success) {
    return { error: 'Invalid setting value provided.' };
  }

  try {
    const settingsRef = doc(firestore, 'settings', 'messaging');
    await setDoc(settingsRef, validatedFields.data, { merge: true });

    revalidatePath('/admin/dashboard/settings/messaging');
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/dashboard', 'layout');
    
    return { message: 'Messaging settings updated successfully.' };
  } catch (e) {
    console.error('Error updating messaging settings:', e);
    return { error: 'An unexpected error occurred.' };
  }
}

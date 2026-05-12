'use server';

import { z } from 'zod';
import { getAdminDb } from '@/lib/firebase-admin';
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
  try {
    const db = await getAdminDb();
    const docSnap = await db.collection('settings').doc('messaging').get();

    if (docSnap.exists) {
        const data = docSnap.data();
        if (MessagingSettingsSchema.safeParse(data).success) {
            return data as MessagingSettings;
        }
    }
  } catch (e) {
    console.error("Error fetching messaging settings:", e);
  }
  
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
    const db = await getAdminDb();
    await db.collection('settings').doc('messaging').set(validatedFields.data, { merge: true });

    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/dashboard', 'layout');
    
    return { message: 'Messaging settings updated successfully.' };
  } catch (e) {
    console.error('Error updating messaging settings:', e);
    return { error: 'An unexpected error occurred.' };
  }
}
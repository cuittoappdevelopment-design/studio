'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

const CompanyDetailsSchema = z.object({
  name: z.string().min(1, 'Company name is required.'),
  address: z.string().optional(),
  phone: z.string().optional(),
  phone2: z.string().optional(),
  whatsapp: z.string().optional(),
  email: z.string().email('Invalid email address.').optional(),
  website: z.string().url('Invalid URL.').optional(),
});

export type CompanyDetails = z.infer<typeof CompanyDetailsSchema>;

export type CompanyDetailsState = {
  message?: string | null;
  error?: string | null;
};

export async function saveCompanyDetails(
  prevState: CompanyDetailsState,
  formData: FormData
): Promise<CompanyDetailsState> {
  const validatedFields = CompanyDetailsSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return { error: 'Invalid data provided. Please check the form.' };
  }

  try {
    const companyDetailsRef = doc(firestore, 'settings', 'companyDetails');
    await setDoc(companyDetailsRef, validatedFields.data, { merge: true });
    
    revalidatePath('/admin/dashboard/company');
    revalidatePath('/contact'); // Revalidate contact page to show new details

    return { message: 'Company details saved successfully.' };
  } catch (e) {
    console.error('Error saving company details:', e);
    if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
        return { error: 'Database permission denied. Please check your Firestore security rules.' };
    }
    return { error: 'An unexpected error occurred.' };
  }
}

export async function getCompanyDetails(): Promise<CompanyDetails | null> {
    try {
        const companyDetailsRef = doc(firestore, 'settings', 'companyDetails');
        const docSnap = await getDoc(companyDetailsRef);

        if (docSnap.exists()) {
            return CompanyDetailsSchema.parse(docSnap.data());
        }

        return null;
    } catch (e) {
        console.error('Error fetching company details:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            console.error("Firestore permission denied. Check your security rules.");
        }
        return null;
    }
}

'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getAdminDb } from '@/lib/firebase-admin';

const CompanyDetailsSchema = z.object({
  name: z.string().min(1, 'Company name is required.'),
  appName: z.string().optional(),
  logoUrl: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  phone2: z.string().optional(),
  whatsapp: z.string().optional(),
  email: z.string().email('Invalid email address.').optional(),
  website: z.string().url('Invalid URL.').optional(),
  registrationNumber: z.string().optional(),
  psiraRegistrationNumber: z.string().optional(),
  psiraTrainingNumber: z.string().optional(),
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
  const rawData = Object.fromEntries(formData.entries());

  const dataToSave: { [key: string]: any } = {
    name: rawData.name,
    appName: rawData.appName,
    address: rawData.address,
    phone: rawData.phone,
    phone2: rawData.phone2,
    whatsapp: rawData.whatsapp,
    email: rawData.email,
    website: rawData.website,
    registrationNumber: rawData.registrationNumber,
    psiraRegistrationNumber: rawData.psiraRegistrationNumber,
    psiraTrainingNumber: rawData.psiraTrainingNumber,
  };
  
  const logoFile = rawData.logo as File | undefined;

  if (logoFile && logoFile.size > 0) {
    if (!logoFile.type.startsWith('image/')) {
        return { error: 'Invalid file type. Please upload an image.' };
    }
    if (logoFile.size > 2 * 1024 * 1024) { // 2MB limit
        return { error: 'File is too large. Please upload an image under 2MB.'};
    }

    try {
        const buffer = await logoFile.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        dataToSave.logoUrl = `data:${logoFile.type};base64,${base64}`;
    } catch(e) {
        console.error('Error processing file upload:', e);
        return { error: 'An unexpected error occurred while processing the file.' };
    }
  }

  const validatedFields = CompanyDetailsSchema.safeParse(dataToSave);

  if (!validatedFields.success) {
    return { error: 'Invalid data provided. Please check the form.' };
  }

  try {
    const db = await getAdminDb();
    await db.collection('settings').doc('companyDetails').set(validatedFields.data, { merge: true });
    
    revalidatePath('/', 'layout');
    revalidatePath('/admin/dashboard/company');

    return { message: 'Company details saved successfully.' };
  } catch (e) {
    console.error('Error saving company details:', e);
    return { error: 'An unexpected error occurred while saving company details.' };
  }
}

export async function getCompanyDetails(): Promise<CompanyDetails | null> {
    try {
        const db = await getAdminDb();
        const docSnap = await db.collection('settings').doc('companyDetails').get();

        if (docSnap.exists) {
            return CompanyDetailsSchema.parse(docSnap.data());
        }

        return null;
    } catch (e) {
        console.error('Error fetching company details:', e);
        return null;
    }
}

'use server';

import { z } from 'zod';
import { getAdminDb } from '@/lib/firebase-admin';
import { revalidatePath } from 'next/cache';

const DocumentSchema = z.object({
  name: z.string().min(1, 'Document name is required.'),
  fileDataUri: z.string().min(1, 'File is required.'),
});

export type SampleDocument = {
  id: string;
  name: string;
  fileDataUri: string;
  createdAt: string;
};

export type DocumentActionState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    name?: string[];
    file?: string[];
  };
};

export async function addSampleDocument(prevState: DocumentActionState, formData: FormData): Promise<DocumentActionState> {
  const file = formData.get('file') as File;
  const name = formData.get('name') as string;

  if (!file || file.size === 0) {
    return {
      error: 'File is required.',
      errors: { file: ['Please select a file to upload.'] }
    };
  }

  let fileDataUri: string;
  try {
    const buffer = await file.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    fileDataUri = `data:${file.type};base64,${base64}`;
  } catch (e) {
    console.error('Error processing file:', e);
    return { error: 'Failed to process file.' };
  }

  const validatedFields = DocumentSchema.safeParse({ name, fileDataUri });

  if (!validatedFields.success) {
    return {
      error: 'Invalid data provided.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    const db = await getAdminDb();
    const documentData = {
      name: validatedFields.data.name,
      fileDataUri: validatedFields.data.fileDataUri,
      createdAt: new Date().toISOString(),
    };
    await db.collection('sampleDocuments').add(documentData);

    revalidatePath('/admin/dashboard/reports/sample-documents');
    return { message: 'Document added successfully.' };
  } catch (e) {
    console.error('Error adding document:', e);
    return { error: 'An unexpected error occurred while adding the document.' };
  }
}

export async function getSampleDocuments(): Promise<SampleDocument[]> {
  try {
    const db = await getAdminDb();
    const documentsSnapshot = await db.collection('sampleDocuments').orderBy('createdAt', 'desc').get();
    
    if (documentsSnapshot.empty) {
      return [];
    }

    return documentsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as SampleDocument[];
    
  } catch (e) {
    console.error('Error fetching documents:', e);
    return [];
  }
}

export async function deleteSampleDocument(docId: string): Promise<{ error?: string }> {
  try {
    if (!docId) {
      return { error: 'Document ID is missing.' };
    }
    const db = await getAdminDb();
    await db.collection('sampleDocuments').doc(docId).delete();
    revalidatePath('/admin/dashboard/reports/sample-documents');
    return {};
  } catch (e) {
    console.error('Error deleting document:', e);
    return { error: 'An unexpected error occurred while deleting document.' };
  }
}


'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, deleteDoc, orderBy, query } from 'firebase/firestore';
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

  // We'll store the file as a Base64 data URI in Firestore.
  // This is suitable for smaller files like images/scans. For larger files, Firebase Storage would be better.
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
    const documentData = {
      name: validatedFields.data.name,
      fileDataUri: validatedFields.data.fileDataUri,
      createdAt: new Date().toISOString(),
    };
    await addDoc(collection(firestore, 'sampleDocuments'), documentData);

    revalidatePath('/admin/dashboard/reports/sample-documents');
    return { message: 'Document added successfully.' };
  } catch (e) {
    console.error('Error adding document:', e);
    return { error: 'An unexpected error occurred while adding the document.' };
  }
}

export async function getSampleDocuments(): Promise<SampleDocument[]> {
  try {
    const documentsRef = collection(firestore, 'sampleDocuments');
    const q = query(documentsRef, orderBy('createdAt', 'desc'));
    const documentsSnapshot = await getDocs(q);
    
    if (documentsSnapshot.empty) {
      return [];
    }

    const documentsList = documentsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as SampleDocument[];
    
    return documentsList;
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
    await deleteDoc(doc(firestore, 'sampleDocuments', docId));
    revalidatePath('/admin/dashboard/reports/sample-documents');
    return {};
  } catch (e) {
    console.error('Error deleting document:', e);
    return { error: 'An unexpected error occurred.' };
  }
}

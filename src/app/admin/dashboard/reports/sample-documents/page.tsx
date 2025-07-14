
'use server';

import { getSampleDocuments } from './actions';
import AddDocumentForm from '@/components/admin/add-document-form';
import DocumentList from '@/components/admin/document-list';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default async function SampleDocumentsPage() {
  const documents = await getSampleDocuments();

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="mb-4">
          <Button asChild variant="outline">
            <Link href="/admin/dashboard/reports">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Documents
            </Link>
          </Button>
        </div>
        <div>
          <h1 className="text-3xl font-bold font-headline">Sample Report Documents</h1>
          <p className="text-muted-foreground mt-1">
            Upload and manage scanned documents for reference.
          </p>
        </div>
        
        <AddDocumentForm />

        <DocumentList documents={documents} />
      </div>
    </div>
  );
}

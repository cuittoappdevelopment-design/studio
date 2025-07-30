
'use client';

import { useState, useEffect, useCallback } from 'react';
import AddDocumentForm from '@/components/admin/add-document-form';
import DocumentList from '@/components/admin/document-list';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { getSampleDocuments, type SampleDocument } from './actions';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-44" />
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4 mt-2" />
            </div>
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-48 w-full" />
        </div>
    );
}

export default function SampleDocumentsPage() {
  const [documents, setDocuments] = useState<SampleDocument[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    const docs = await getSampleDocuments();
    setDocuments(docs);
    setLoading(false);
  }, []);
  
  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);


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
        
        <AddDocumentForm onDocumentAdded={fetchDocuments} />

        {loading ? (
            <Skeleton className="h-48 w-full" />
        ) : (
            <DocumentList documents={documents} onDocumentDeleted={fetchDocuments} />
        )}
      </div>
    </div>
  );
}

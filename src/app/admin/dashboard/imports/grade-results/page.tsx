
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import GradeResultsImportForm from '@/components/admin/imports/grade-results-import-form';

export default function BulkImportGradeResultsPage() {
    
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/imports">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Imports
                        </Link>
                    </Button>
                </div>

                <div>
                    <h1 className="text-3xl font-bold font-headline">Bulk Import Grade Results</h1>
                    <p className="text-muted-foreground mt-1">
                        Select a grade, then choose one or more classes to generate a results template for.
                    </p>
                </div>
                
                <GradeResultsImportForm />
            </div>
        </div>
    );
}

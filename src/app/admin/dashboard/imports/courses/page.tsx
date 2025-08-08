
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import CoursesImportForm from '@/components/admin/imports/courses-import-form';
import { useRouter } from 'next/navigation';

export default function ImportCoursesPage() {
    const router = useRouter();
    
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
                    <h1 className="text-3xl font-bold font-headline">Import Courses</h1>
                    <p className="text-muted-foreground mt-1">
                        Download the template, fill it out, and upload it to bulk import course data.
                    </p>
                </div>
                
                <CoursesImportForm router={router} />
            </div>
        </div>
    );
}

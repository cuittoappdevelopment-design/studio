
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import PaymentAllocationsImportForm from '@/components/admin/imports/payment-allocations-import-form';
import { useRouter } from 'next/navigation';

export default function ImportPaymentAllocationsPage() {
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
                    <h1 className="text-3xl font-bold font-headline">Import Payment Allocations & Enrollments</h1>
                    <p className="text-muted-foreground mt-1">
                        Upload an Excel file to bulk allocate existing payments and enroll students in classes.
                    </p>
                </div>
                
                <PaymentAllocationsImportForm router={router} />
            </div>
        </div>
    );
}

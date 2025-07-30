
'use server';

import { getRefundDeductionById } from '../../actions';
import EditRefundDeductionForm from '@/components/admin/edit-refund-deduction-form';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default async function EditRefundDeductionPage({ params }: { params: { id: string } }) {
    const deduction = await getRefundDeductionById(params.id);

    if (!deduction) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                 <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/settings/refund-deductions">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Refund Deductions
                        </Link>
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>Deduction Not Found</CardTitle>
                        <CardDescription>The deduction entry you are trying to edit does not exist.</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/settings/refund-deductions">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to History
                        </Link>
                    </Button>
                </div>

                <div>
                    <h1 className="text-3xl font-bold font-headline">Edit Refund Deduction</h1>
                    <p className="text-muted-foreground mt-1">
                        Editing deduction entry.
                    </p>
                </div>

                <EditRefundDeductionForm deduction={deduction} />
            </div>
        </div>
    );
}


'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getRefundDeductionById, type RefundDeduction } from '../../actions';
import EditRefundDeductionForm from '@/components/admin/edit-refund-deduction-form';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-40" />
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4" />
            </div>
            <Skeleton className="h-64 w-full" />
        </div>
    );
}

export default function EditRefundDeductionPage() {
    const params = useParams();
    const router = useRouter();
    const id = typeof params.id === 'string' ? params.id : '';

    const [deduction, setDeduction] = useState<RefundDeduction | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) {
            setLoading(false);
            return;
        }

        getRefundDeductionById(id).then(data => {
            setDeduction(data);
            setLoading(false);
        });
    }, [id]);

    if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <PageSkeleton />
            </div>
        );
    }
    
    if (!deduction) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                 <div className="mb-4">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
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
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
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

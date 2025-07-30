'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getPaymentById, type Payment } from '../../../actions';
import ViewAllocationDetails from '@/components/admin/view-allocation-details';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-40" />
            <Card>
                <CardHeader>
                    <Skeleton className="h-7 w-1/3" />
                    <Skeleton className="h-4 w-2/3" />
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-px w-full" />
                    <Skeleton className="h-32 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}

export default function ViewAllocatedPaymentPage() {
    const params = useParams();
    const router = useRouter();
    const id = typeof params.id === 'string' ? params.id : '';

    const [payment, setPayment] = useState<Payment | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            getPaymentById(id).then(data => {
                setPayment(data);
                setLoading(false);
            });
        } else {
            setLoading(false);
        }
    }, [id]);

    if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <PageSkeleton />
            </div>
        );
    }
    
    if (!payment || !payment.allocated) {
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
                        <CardTitle>Allocation Not Found</CardTitle>
                        <CardDescription>The allocation you are trying to view does not exist or the payment is unallocated.</CardDescription>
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
                <ViewAllocationDetails payment={payment} />
            </div>
        </div>
    );
}

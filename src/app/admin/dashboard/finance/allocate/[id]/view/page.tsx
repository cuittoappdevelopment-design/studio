
'use server';

import { getPaymentById } from '../../../actions';
import ViewAllocationDetails from '@/components/admin/view-allocation-details';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default async function ViewAllocatedPaymentPage({ params }: { params: { id: string }}) {
    const payment = await getPaymentById(params.id);

    if (!payment || !payment.allocated) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                 <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/finance">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Finance Management
                        </Link>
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
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/finance">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Finance Management
                        </Link>
                    </Button>
                </div>
                <ViewAllocationDetails payment={payment} />
            </div>
        </div>
    );
}

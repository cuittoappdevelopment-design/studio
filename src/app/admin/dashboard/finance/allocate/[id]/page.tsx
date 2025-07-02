'use server';

import { getPaymentById, getPaidCourseIdsForStudent } from '../../actions';
import { getCoursesWithCurrentPrices } from '../../../prices/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import AllocationForm from '@/components/admin/allocation-form';
import ViewAllocationDetails from '@/components/admin/view-allocation-details';

export default async function AllocatePaymentPage({ params }: { params: { id: string }}) {
    const payment = await getPaymentById(params.id);

    if (!payment) {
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
                        <CardTitle>Payment Not Found</CardTitle>
                        <CardDescription>The payment you are trying to manage does not exist.</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    let pageContent;

    if (payment.allocated) {
        pageContent = <ViewAllocationDetails payment={payment} />;
    } else {
        const coursesWithPrices = await getCoursesWithCurrentPrices();
        const paidCourseIdsSet = await getPaidCourseIdsForStudent(payment.studentId);
        const paidCourseIds = Array.from(paidCourseIdsSet);
        pageContent = <AllocationForm payment={payment} courses={coursesWithPrices} paidCourseIds={paidCourseIds} />;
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
                {pageContent}
            </div>
        </div>
    );
}

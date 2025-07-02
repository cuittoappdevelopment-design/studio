'use server';

import { getPaymentById, getPaidCourseIdsForStudent } from '../../actions';
import { getCoursesWithCurrentPrices } from '../../../prices/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import AllocationForm from '@/components/admin/allocation-form';

export default async function AllocatePaymentPage({ params }: { params: { id: string }}) {
    const payment = await getPaymentById(params.id);
    const coursesWithPrices = await getCoursesWithCurrentPrices();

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
                        <CardDescription>The payment you are trying to allocate does not exist.</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

     if (payment.allocated) {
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
                        <CardTitle>Payment Already Allocated</CardTitle>
                        <CardDescription>This payment has already been allocated to one or more courses and cannot be changed.</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        )
    }

    const paidCourseIdsSet = await getPaidCourseIdsForStudent(payment.studentId);
    const paidCourseIds = Array.from(paidCourseIdsSet);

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
                <AllocationForm payment={payment} courses={coursesWithPrices} paidCourseIds={paidCourseIds} />
            </div>
        </div>
    );
}



'use server';

import { getPaymentById, getCourseBalancesForStudent } from '../../actions';
import { getCoursesWithCurrentPrices } from '../../../prices/actions';
import { getCurrentPsiraReportPrice } from '../../../psira-prices/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import AllocationForm from '@/components/admin/allocation-form';
import { getCourses, type Course } from '../../../courses/actions';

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

    const allCourses = await getCourses();
    const coursesWithPrices = await getCoursesWithCurrentPrices();
    const currentPsiraPrice = await getCurrentPsiraReportPrice();

    const coursesWithFullInfo = allCourses.map(course => {
        const priceInfo = coursesWithPrices.find(cwp => cwp.id === course.id);
        return {
            ...course,
            price: priceInfo?.price,
        };
    });

    const paidCourseIdsSet = new Set<string>(); // We will let the form handle displaying paid courses
    const courseBalances = await getCourseBalancesForStudent(payment.studentId, payment.id);

    // Convert Map to a plain object for client component compatibility
    const courseBalancesObject = Object.fromEntries(courseBalances);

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
                <AllocationForm 
                    payment={payment} 
                    courses={coursesWithFullInfo} 
                    paidCourseIds={Array.from(paidCourseIdsSet)} 
                    courseBalances={courseBalancesObject}
                    currentPsiraPrice={currentPsiraPrice?.price}
                />
            </div>
        </div>
    );
}

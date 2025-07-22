

'use server';

import { getPaymentById, getCourseBalancesForStudent } from '../../actions';
import { getCoursesWithCurrentPrices } from '../../../prices/actions';
import { getCurrentPsiraReportPrice } from '../../../psira-prices/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import AllocationForm from '@/components/admin/allocation-form';
import { getClassesForStudent } from '../../../classes/actions';
import { getCourseById } from '../../../courses/actions';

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

    const studentClassHistory = await getClassesForStudent(payment.studentId);
    const courseBalances = await getCourseBalancesForStudent(payment.studentId, payment.id);

    const enrolledCourseIds = new Set(studentClassHistory.map(cls => cls.courseId));
    
    // Fetch details for all courses to get names, codes, etc.
    const allCoursesWithPrices = await getCoursesWithCurrentPrices();

    // Filter to get only the courses the student is enrolled in and has a balance on.
    const coursesToAllocate = allCoursesWithPrices.filter(course => {
        const balance = courseBalances.get(course.id);
        return enrolledCourseIds.has(course.id) && balance !== undefined && balance > 0.001;
    });

    const currentPsiraPrice = await getCurrentPsiraReportPrice();
    const paidCourseIdsSet = new Set<string>(); // We will let the form handle displaying paid courses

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
                    courses={coursesToAllocate} 
                    paidCourseIds={Array.from(paidCourseIdsSet)} 
                    courseBalances={courseBalancesObject}
                    currentPsiraPrice={currentPsiraPrice?.price}
                />
            </div>
        </div>
    );
}

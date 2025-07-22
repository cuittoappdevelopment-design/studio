

'use server';

import { getPaymentById, getCourseBalancesForStudent, getPaymentsForStudent } from '../../actions';
import { getCoursesWithCurrentPrices } from '../../../prices/actions';
import { getCurrentPsiraReportPrice } from '../../../psira-prices/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, History } from 'lucide-react';
import AllocationForm from '@/components/admin/allocation-form';
import { getClassesForStudent } from '../../../classes/actions';
import AllocationHistoryList from '@/components/admin/allocation-history-list';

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

    const [studentClassHistory, courseBalances, allStudentPayments, allCoursesWithPrices, currentPsiraPrice] = await Promise.all([
        getClassesForStudent(payment.studentId),
        getCourseBalancesForStudent(payment.studentId, payment.id),
        getPaymentsForStudent(payment.studentId),
        getCoursesWithCurrentPrices(),
        getCurrentPsiraReportPrice()
    ]);

    const enrolledCourseIds = new Set(studentClassHistory.map(cls => cls.courseId));
    
    // Filter to get only the courses the student is enrolled in and has a balance on.
    const coursesToAllocate = allCoursesWithPrices.filter(course => {
        const balance = courseBalances.get(course.id);
        return enrolledCourseIds.has(course.id) && balance !== undefined && balance > 0.001;
    });

    const paidCourseIdsSet = new Set<string>(); // We will let the form handle displaying paid courses

    // Convert Map to a plain object for client component compatibility
    const courseBalancesObject = Object.fromEntries(courseBalances);

    const previousAllocations = allStudentPayments.filter(p => p.allocated && p.id !== payment.id);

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
                <div className="mt-8">
                     <AllocationHistoryList
                        title="Student's Past Allocations"
                        description="A record of how previous payments have been allocated for this student."
                        icon={<History className="h-6 w-6" />}
                        payments={previousAllocations}
                        emptyMessage="This student has no previous payment allocations."
                    />
                </div>
            </div>
        </div>
    );
}

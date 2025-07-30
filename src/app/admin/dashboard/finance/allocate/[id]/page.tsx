'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getPaymentById, getCourseBalancesForStudent, getPaymentsForStudent, type Payment } from '../../actions';
import { getCoursesWithCurrentPrices, type CourseWithPrice } from '../../../prices/actions';
import { getCurrentPsiraReportPrice, type PsiraReportPrice } from '../../../psira-prices/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, History } from 'lucide-react';
import AllocationForm from '@/components/admin/allocation-form';
import { getClassesForStudent, type ClassData } from '../../../classes/actions';
import AllocationHistoryList from '@/components/admin/allocation-history-list';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-80 w-full" />
            <Skeleton className="h-48 w-full" />
        </div>
    );
}

type PageData = {
    payment: Payment;
    coursesToAllocate: CourseWithPrice[];
    paidCourseIds: string[];
    courseBalances: Record<string, number>;
    previousAllocations: Payment[];
    currentPsiraPrice?: number;
};

export default function AllocatePaymentPage() {
    const params = useParams();
    const router = useRouter();
    const id = typeof params.id === 'string' ? params.id : '';

    const [pageData, setPageData] = useState<PageData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            if (!id) {
                setLoading(false);
                return;
            }
            setLoading(true);
            const payment = await getPaymentById(id);

            if (!payment) {
                setLoading(false);
                return;
            }

            const [studentClassHistory, courseBalances, allStudentPayments, allCoursesWithPrices, currentPsiraPrice] = await Promise.all([
                getClassesForStudent(payment.studentId),
                getCourseBalancesForStudent(payment.studentId, payment.id),
                getPaymentsForStudent(payment.studentId),
                getCoursesWithCurrentPrices(),
                getCurrentPsiraReportPrice()
            ]);

            const enrolledCourseIds = new Set(studentClassHistory.map(cls => cls.courseId));
            
            const coursesToAllocate = allCoursesWithPrices.filter(course => {
                const balance = courseBalances.get(course.id);
                return enrolledCourseIds.has(course.id) && balance !== undefined && balance > 0.001;
            });

            const paidCourseIdsSet = new Set<string>();
            const courseBalancesObject = Object.fromEntries(courseBalances);
            const previousAllocations = allStudentPayments.filter(p => p.allocated && p.id !== payment.id);

            setPageData({
                payment,
                coursesToAllocate,
                paidCourseIds: Array.from(paidCourseIdsSet),
                courseBalances: courseBalancesObject,
                previousAllocations,
                currentPsiraPrice: currentPsiraPrice?.price,
            });
            setLoading(false);
        }
        fetchData();
    }, [id]);

    if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <PageSkeleton />
            </div>
        );
    }
    
    if (!pageData || !pageData.payment) {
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
                        <CardTitle>Payment Not Found</CardTitle>
                        <CardDescription>The payment you are trying to manage does not exist.</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    const { payment, coursesToAllocate, paidCourseIds, courseBalances, previousAllocations, currentPsiraPrice } = pageData;

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                </div>
                <AllocationForm 
                    payment={payment} 
                    courses={coursesToAllocate} 
                    paidCourseIds={paidCourseIds} 
                    courseBalances={courseBalances}
                    currentPsiraPrice={currentPsiraPrice}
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

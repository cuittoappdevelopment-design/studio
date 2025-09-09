

'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getStudentById } from '../edit/actions';
import ViewStudentDetails from '@/components/admin/view-student-details';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { getAdminUser, type UserData } from '@/app/admin/dashboard/actions';
import { getPaymentsForStudent, getAccountsPayable, type Payment, type Payable } from '@/app/admin/dashboard/finance/actions';
import { getClassesForStudent, type ClassData } from '@/app/admin/dashboard/classes/actions';
import { getAllClassResults, type AllClassResults } from '@/app/admin/dashboard/classes/[id]/results/actions';
import { getCoursesWithCurrentPrices, type CourseWithPrice } from '@/app/admin/dashboard/prices/actions';
import { Skeleton } from '@/components/ui/skeleton';
import { getRatingCriteria } from '../../../settings/ratings/actions';
import type { MasterRatingCriterion } from '../../../settings/ratings/actions';

function PageSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    )
}

type PageData = {
    student: UserData;
    paymentHistory: Payment[];
    classHistory: ClassData[];
    allResults: AllClassResults;
    coursesWithPrices: CourseWithPrice[];
    payableHistory: Payable[];
    ratingCriteria: MasterRatingCriterion[];
}

export default function ViewStudentPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : '';

  const [pageData, setPageData] = useState<PageData | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
        setLoading(true);
        const adminUser = await getAdminUser();
        const hasAdminRole = adminUser?.roles.includes('admin') ?? false;
        setIsAdmin(hasAdminRole);

        if (id) { 
            const student = await getStudentById(id);
            if (student) {
                // Fetch all payables and then filter, mimicking the working report page logic.
                const [paymentHistory, classHistory, allResults, coursesWithPrices, allPayables, ratingCriteria] = await Promise.all([
                    getPaymentsForStudent(student.id),
                    getClassesForStudent(student.id),
                    getAllClassResults(),
                    getCoursesWithCurrentPrices(),
                    getAccountsPayable(), 
                    getRatingCriteria(),
                ]);

                const studentPayableHistory = allPayables.filter(p => p.studentNumber === student.studentNumber);

                setPageData({
                    student,
                    paymentHistory,
                    classHistory,
                    allResults,
                    coursesWithPrices,
                    payableHistory: studentPayableHistory,
                    ratingCriteria,
                });
            }
        }
        setLoading(false);
    }
    fetchData();
  }, [id]);

  if (loading) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <PageSkeleton />
            </div>
        </div>
    )
  }
  
  if (!pageData) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <Card>
                    <CardHeader>
                        <CardTitle>Student Not Found</CardTitle>
                        <CardDescription>
                            The student you are trying to view does not exist.
                        </CardDescription>
                    </CardHeader>
                     <CardContent>
                        <Button variant="outline" onClick={() => router.back()}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
  }

  const { student, paymentHistory, classHistory, allResults, coursesWithPrices, payableHistory, ratingCriteria } = pageData;

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
        </div>
        <ViewStudentDetails 
            student={student} 
            paymentHistory={paymentHistory} 
            classHistory={classHistory} 
            allResults={allResults}
            coursesWithPrices={coursesWithPrices}
            payableHistory={payableHistory}
            ratingCriteria={ratingCriteria}
            viewMode="admin"
        />
      </div>
    </div>
  );
}

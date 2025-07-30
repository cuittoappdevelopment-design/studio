'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getClassById } from '../../actions';
import { getCourseById } from '../../../courses/actions';
import { getSubmissionForClass } from './actions';
import { getCurrentPsiraReportPrice } from '../../../psira-prices/actions';
import PsiraBatchSubmissionForm from '@/components/admin/psira-batch-submission-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { isAfter, parseISO, endOfDay } from 'date-fns';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { getUsers } from '../../../actions';
import { getResultsForClass } from '../results/actions';
import { Skeleton } from '@/components/ui/skeleton';
import type { ClassData } from '../../actions';
import type { Course } from '../../../courses/actions';
import type { PsiraBatchSubmission } from './actions';
import type { UserData } from '../../../actions';
import type { SavedResult } from '../results/actions';
import type { PsiraReportPrice } from '../../../psira-prices/actions';


function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-48" />
            <div>
                <Skeleton className="h-9 w-1/3" />
                <Skeleton className="h-5 w-2/3 mt-1" />
            </div>
            <Skeleton className="h-96 w-full" />
        </div>
    )
}

type PageData = {
    classData: ClassData;
    course: Course;
    savedSubmission: PsiraBatchSubmission | null;
    currentPrice: PsiraReportPrice | null;
    employees: UserData[];
    allResultsCaptured: boolean;
};

export default function PsiraSubmissionsPage() {
    const params = useParams();
    const router = useRouter();
    const id = typeof params.id === 'string' ? params.id : '';

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [pageData, setPageData] = useState<PageData | null>(null);

    useEffect(() => {
        if (!id) {
            setError('Invalid class ID.');
            setLoading(false);
            return;
        }

        async function fetchData() {
            setLoading(true);
            try {
                const classData = await getClassById(id);
                if (!classData) {
                    throw new Error('Class Not Found');
                }
                
                const isCompleted = isAfter(new Date(), endOfDay(parseISO(classData.endDate)));
                if (!isCompleted) {
                    throw new Error('PSIRA submissions can only be captured for classes that have been completed.');
                }
                 if (classData.enrolledStudents.length === 0) {
                    throw new Error('Cannot create a submission for a class with no enrolled students.');
                }

                const course = await getCourseById(classData.courseId);
                if (!course) {
                    throw new Error('Course not found for this class.');
                }

                const [savedSubmission, currentPrice, allUsers, savedResults] = await Promise.all([
                    getSubmissionForClass(classData.id),
                    getCurrentPsiraReportPrice(),
                    getUsers(),
                    getResultsForClass(classData.id),
                ]);

                const allResultsCaptured = classData.enrolledStudents.every(student => {
                    const studentResult = savedResults[student.studentId];
                    return studentResult && Object.keys(studentResult.modules || {}).length > 0;
                });
                
                if (!allResultsCaptured) {
                    throw new Error('All student results for this class must be captured before a PSIRA submission can be made.');
                }

                setPageData({
                    classData,
                    course,
                    savedSubmission,
                    currentPrice,
                    employees: allUsers.filter(u => u.roles.includes('employee')),
                    allResultsCaptured,
                });

            } catch (err) {
                setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            } finally {
                setLoading(false);
            }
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
    
    if (error || !pageData) {
         return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>{error === 'Class Not Found' ? 'Class Not Found' : 'Not Available'}</AlertTitle>
                    <AlertDescription>
                        {error}
                        {error?.includes('results must be captured') && (
                             <Button asChild variant="link" className="p-0 h-auto ml-1">
                                <Link href={`/admin/dashboard/classes/${id}/results`}>Go to Capture Results page.</Link>
                            </Button>
                        )}
                    </AlertDescription>
                </Alert>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
            </div>
        );
    }

    const { classData, course, savedSubmission, currentPrice, employees } = pageData;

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
                    <h1 className="text-3xl font-bold font-headline">PSIRA Batch Submission</h1>
                    <p className="text-muted-foreground mt-1">
                        Capture the submission details for the entire class: #{classData.classIdNumber} - {classData.courseName}.
                    </p>
                </div>
                
                <PsiraBatchSubmissionForm 
                    classData={classData}
                    course={course}
                    savedSubmission={savedSubmission}
                    currentPsiraPrice={currentPrice}
                    employees={employees}
                />
            </div>
        </div>
    );
}

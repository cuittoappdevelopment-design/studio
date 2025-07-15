
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { getUserProfileByEmail } from '../../profile/actions';
import { getStudentDashboardDataForClass } from '../../certificate/[classId]/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { SavedResult } from '@/app/admin/dashboard/classes/[id]/results/actions';
import type { CompanyDetails } from '@/app/admin/dashboard/company/actions';

import { Card, CardContent } from '@/components/ui/card';
import StudentResultStatement from '@/components/admin/student-result-statement';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[800px] w-full" />
        </div>
    )
}

type FetchedData = {
    classData: ClassData | null;
    course: Course | null;
    studentResults: SavedResult | null;
    companyDetails: CompanyDetails | null;
    classModuleAverages: Record<string, number | null>;
}

export default function StudentResultsClientPage() {
    const params = useParams();
    const classId = params.classId as string;

    const [student, setStudent] = useState<UserData | null>(null);
    const [data, setData] = useState<FetchedData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchStudentData = async () => {
            setLoading(true);
            setError(null);
            try {
                const email = localStorage.getItem('loggedInUserEmail');
                if (!email) {
                    throw new Error('Authentication error. Please log in again.');
                }
                
                const studentProfile = await getUserProfileByEmail(email);
                if (!studentProfile) {
                    throw new Error('Could not find a profile for the logged-in user.');
                }
                setStudent(studentProfile);

                const fetchedData = await getStudentDashboardDataForClass(studentProfile.id, classId);
                setData(fetchedData);
            } catch (e) {
                setError(e instanceof Error ? e.message : 'Failed to load page data.');
            } finally {
                setLoading(false);
            }
        };

        if (classId) {
            fetchStudentData();
        }
    }, [classId]);

    if (loading) {
        return (
            <div className="p-4 md:p-8 bg-muted/20 min-h-screen">
                <div className="max-w-4xl mx-auto space-y-8">
                   <PageSkeleton />
                </div>
            </div>
        );
    }
    
    if (error) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error Loading Page</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            </div>
        );
    }

    if (!data?.classData || !data?.course || !data.studentResults || !student) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <div className="mb-4 print:hidden">
                    <Button asChild variant="outline">
                        <Link href="/dashboard/class-history">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Class History
                        </Link>
                    </Button>
                </div>
                <Card>
                    <CardContent className="p-6">
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Data Not Found</AlertTitle>
                            <AlertDescription>
                                Could not load the statement of results for this class. Please ensure results are captured.
                            </AlertDescription>
                        </Alert>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8 bg-muted/20 min-h-screen">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="print:hidden">
                    <Button asChild variant="outline">
                        <Link href="/dashboard/class-history">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Class History
                        </Link>
                    </Button>
                </div>
                <div className="statement-container" data-student-id={student.id}>
                    <StudentResultStatement
                        student={{
                            studentId: student.id,
                            studentName: student.name,
                            studentNumber: student.studentNumber,
                            identityNumber: student.identityNumber,
                            enrolledAt: ''
                        }}
                        classData={data.classData}
                        course={data.course}
                        companyDetails={data.companyDetails}
                        studentResults={data.studentResults}
                        classModuleAverages={data.classModuleAverages}
                    />
                </div>
            </div>
        </div>
    );
}

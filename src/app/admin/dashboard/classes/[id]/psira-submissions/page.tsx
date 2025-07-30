
'use server';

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

export default async function PsiraSubmissionsPage({ params }: { params: { id: string }}) {
    if (!params.id) {
        return <div>Invalid class ID.</div>;
    }

    const classData = await getClassById(params.id);
    
    if (!classData) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <Card><CardHeader><CardTitle>Class Not Found</CardTitle></CardHeader></Card>
            </div>
        );
    }
    
    const isCompleted = isAfter(new Date(), endOfDay(parseISO(classData.endDate)));
    if (!isCompleted) {
         return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Not Available</AlertTitle>
                    <AlertDescription>PSIRA submissions can only be captured for classes that have been completed.</AlertDescription>
                </Alert>
                <Button asChild variant="outline" className="mt-4">
                    <Link href={`/admin/dashboard/classes/${classData.id}`}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Class Management
                    </Link>
                </Button>
            </div>
        );
    }

    const course = await getCourseById(classData.courseId);
    if (!course) {
        return <div className="p-4 md:p-8 max-w-4xl mx-auto"><Alert variant="destructive"><AlertTitle>Course not found for this class.</AlertTitle></Alert></div>
    }
    
    const [savedSubmission, currentPrice, allUsers, savedResults] = await Promise.all([
        getSubmissionForClass(classData.id),
        getCurrentPsiraReportPrice(),
        getUsers(),
        getResultsForClass(classData.id),
    ]);

    const employees = allUsers.filter(u => u.roles.includes('employee'));
    
    if (classData.enrolledStudents.length === 0) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                 <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href={`/admin/dashboard/classes/${classData.id}`}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Class Management
                        </Link>
                    </Button>
                </div>
                <Card>
                    <CardContent className="pt-6">
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>No Students</AlertTitle>
                            <AlertDescription>Cannot create a submission for a class with no enrolled students.</AlertDescription>
                        </Alert>
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    const allResultsCaptured = classData.enrolledStudents.every(student => {
        const studentResult = savedResults[student.studentId];
        return studentResult && Object.keys(studentResult.modules || {}).length > 0;
    });

    if (!allResultsCaptured) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Results Not Captured</AlertTitle>
                    <AlertDescription>
                        All student results for this class must be captured before a PSIRA submission can be made.
                        <Button asChild variant="link" className="p-0 h-auto ml-1">
                            <Link href={`/admin/dashboard/classes/${classData.id}/results`}>Go to Capture Results page.</Link>
                        </Button>
                    </AlertDescription>
                </Alert>
                <Button asChild variant="outline" className="mt-4">
                    <Link href={`/admin/dashboard/classes/${classData.id}`}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Class Management
                    </Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href={`/admin/dashboard/classes/${classData.id}`}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Class Management
                        </Link>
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

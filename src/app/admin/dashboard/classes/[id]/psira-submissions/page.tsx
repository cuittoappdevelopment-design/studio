
'use server';

import { getClassById } from '../../actions';
import { getCourseById } from '../../../courses/actions';
import { getSubmissionsForClass } from './actions';
import PsiraSubmissionsForm from '@/components/admin/psira-submissions-form';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { isAfter, parseISO, endOfDay } from 'date-fns';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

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
    
    const savedSubmissions = await getSubmissionsForClass(classData.id);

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
                    <h1 className="text-3xl font-bold font-headline">PSIRA Submissions</h1>
                    <p className="text-muted-foreground mt-1">
                        Capture submission details for class #{classData.classIdNumber} - {classData.courseName}.
                    </p>
                </div>
                
                <PsiraSubmissionsForm 
                    classData={classData}
                    course={course}
                    savedSubmissions={savedSubmissions}
                />
            </div>
        </div>
    );
}

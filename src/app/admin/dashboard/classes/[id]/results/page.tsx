'use server';

import { getClassById } from '../../actions';
import { getCourseById } from '../../../courses/actions';
import { getResultsForClass } from './actions';
import CaptureResultsForm from '@/components/admin/capture-results-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { isAfter, parseISO, endOfDay } from 'date-fns';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export default async function CaptureResultsPage({ params }: { params: { id: string }}) {
    const classData = await getClassById(params.id);

    if (!classData) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <Card>
                        <CardHeader>
                            <CardTitle>Class Not Found</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Button asChild variant="outline">
                                <Link href="/admin/dashboard/classes">
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to Class Management
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    const course = await getCourseById(classData.courseId);
    if (!course) {
        // This case is unlikely if a class exists, but good to handle.
        return <div>Course data for this class is missing.</div>;
    }
    
    const now = new Date();
    const end = endOfDay(parseISO(classData.endDate));
    const isCompleted = isAfter(now, end);

    if (!isCompleted) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Action Not Allowed</AlertTitle>
                    <AlertDescription>
                        Results can only be captured for classes that have been completed. This class is still active or upcoming.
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
    
    const savedResults = await getResultsForClass(params.id);

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href={`/admin/dashboard/classes/${classData.id}`}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Class Management
                        </Link>
                    </Button>
                </div>

                <div>
                    <div className="flex items-center gap-4">
                        <h1 className="text-3xl font-bold font-headline">Capture Assignment Results</h1>
                    </div>
                     <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-base">#{classData.classIdNumber}</Badge>
                        <p className="text-muted-foreground">{classData.courseName}</p>
                    </div>
                </div>

                <CaptureResultsForm 
                    classData={classData} 
                    course={course}
                    savedResults={savedResults}
                />
            </div>
        </div>
    )
}

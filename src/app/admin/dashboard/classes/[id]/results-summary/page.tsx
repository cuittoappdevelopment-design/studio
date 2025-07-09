
'use server';

import { getClassById } from '../../actions';
import { getCourseById } from '../../../courses/actions';
import { getResultsForClass } from '../results/actions';
import ClassResultsSummary from '@/components/admin/class-results-summary';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { isAfter, parseISO, endOfDay } from 'date-fns';

export default async function ResultsSummaryPage({ params }: { params: { id: string }}) {
    if (!params.id) {
        return <div>Invalid class ID.</div>;
    }
    
    const classData = await getClassById(params.id);
    
    if (!classData) {
        return (
            <div className="p-4 md:p-8 max-w-7xl mx-auto">
                 <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href={`/admin/dashboard/classes/${params.id}`}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Class Management
                        </Link>
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>Class Not Found</CardTitle>
                    </CardHeader>
                </Card>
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
                    <AlertDescription>The results summary is only available for classes that have been completed.</AlertDescription>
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
    const savedResults = await getResultsForClass(classData.id);

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                <div className="mb-4 print:hidden">
                    <Button asChild variant="outline">
                        <Link href={`/admin/dashboard/classes/${classData.id}`}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Class Management
                        </Link>
                    </Button>
                </div>
                
                <ClassResultsSummary 
                    classData={classData}
                    course={course}
                    savedResults={savedResults}
                />
            </div>
        </div>
    );
}

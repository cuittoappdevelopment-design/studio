'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getClassById } from '../../actions';
import { getCourseById } from '../../../courses/actions';
import { getResultsForClass } from '../results/actions';
import ClassResultsSummary from '@/components/admin/class-results-summary';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { isAfter, parseISO, endOfDay } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import type { ClassData } from '../../actions';
import type { Course } from '../../../courses/actions';
import type { SavedResult } from '../results/actions';


function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

type PageData = {
    classData: ClassData;
    course: Course;
    savedResults: Record<string, SavedResult>;
};

export default function ResultsSummaryPage() {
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
                    throw new Error('The results summary is only available for classes that have been completed.');
                }

                const course = await getCourseById(classData.courseId);
                 if (!course) {
                    throw new Error('Course data for this class is missing.');
                }
                const savedResults = await getResultsForClass(classData.id);
                
                setPageData({ classData, course, savedResults });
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
            <div className="p-4 md:p-8 max-w-7xl mx-auto">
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
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
            </div>
        );
    }
    
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                <div className="mb-4 print:hidden">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                </div>
                
                <ClassResultsSummary 
                    classData={pageData.classData}
                    course={pageData.course}
                    savedResults={pageData.savedResults}
                />
            </div>
        </div>
    );
}

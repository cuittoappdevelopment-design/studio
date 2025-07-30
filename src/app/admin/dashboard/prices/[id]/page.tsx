'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getCourseById, type Course } from '../../courses/actions';
import { getPricesForCourse, type CoursePrice } from '../actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import AddCoursePriceForm from '@/components/admin/add-course-price-form';
import CoursePriceHistoryList from '@/components/admin/course-price-history-list';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-40" />
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4" />
            </div>
            <div className="grid md:grid-cols-2 gap-8">
                <Skeleton className="h-64 w-full" />
                <Skeleton className="h-80 w-full" />
            </div>
        </div>
    );
}

export default function ManageCoursePricePage() {
    const params = useParams();
    const router = useRouter();
    const id = typeof params.id === 'string' ? params.id : '';

    const [course, setCourse] = useState<Course | null>(null);
    const [prices, setPrices] = useState<CoursePrice[]>([]);
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        if (!id) {
            setLoading(false);
            return;
        }

        async function fetchData() {
            setLoading(true);
            const [courseData, pricesData] = await Promise.all([
                getCourseById(id),
                getPricesForCourse(id),
            ]);
            setCourse(courseData);
            setPrices(pricesData);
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

    if (!course) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <Card>
                        <CardHeader>
                            <CardTitle>Course Not Found</CardTitle>
                            <CardDescription>
                                The course you are trying to manage does not exist.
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
                    <div className="flex items-center gap-2">
                        <h1 className="text-3xl font-bold font-headline">{course.name}</h1>
                        {course.courseCode && <Badge variant="secondary" className="text-lg">{course.courseCode}</Badge>}
                    </div>
                    <p className="text-muted-foreground mt-1">
                        View price history and add a new price for this course.
                    </p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-8 items-start">
                    <AddCoursePriceForm courseId={course.id} />
                    <CoursePriceHistoryList prices={prices} />
                </div>

            </div>
        </div>
    );
}

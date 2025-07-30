'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getPriceById, type CoursePrice } from '../../actions';
import { getCourseById, type Course } from '../../../courses/actions';
import EditCoursePriceForm from '@/components/admin/edit-course-price-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-40" />
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4" />
            </div>
            <Skeleton className="h-64 w-full" />
        </div>
    );
}


export default function EditCoursePricePage() {
    const params = useParams();
    const router = useRouter();
    const id = typeof params.id === 'string' ? params.id : '';

    const [price, setPrice] = useState<CoursePrice | null>(null);
    const [course, setCourse] = useState<Course | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) {
            setLoading(false);
            return;
        }

        async function fetchData() {
            setLoading(true);
            const priceData = await getPriceById(id);
            setPrice(priceData);

            if (priceData) {
                const courseData = await getCourseById(priceData.courseId);
                setCourse(courseData);
            }
            setLoading(false);
        }
        fetchData();
    }, [id]);

    if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <PageSkeleton />
            </div>
        )
    }
    
    if (!price) {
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
                        <CardTitle>Price Not Found</CardTitle>
                        <CardDescription>The price you are trying to edit does not exist.</CardDescription>
                    </CardHeader>
                </Card>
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
                        <h1 className="text-3xl font-bold font-headline">{course?.name ?? 'Course'}</h1>
                        {course?.courseCode && <Badge variant="secondary" className="text-lg">{course.courseCode}</Badge>}
                    </div>
                    <p className="text-muted-foreground mt-1">
                        Editing price entry.
                    </p>
                </div>

                <EditCoursePriceForm price={price} />
            </div>
        </div>
    );
}

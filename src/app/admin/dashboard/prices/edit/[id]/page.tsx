
'use server';

import { getPriceById } from '../../actions';
import { getCourseById } from '../../../courses/actions';
import EditCoursePriceForm from '@/components/admin/edit-course-price-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default async function EditCoursePricePage({ params }: { params: { id: string } }) {
    const price = await getPriceById(params.id);

    if (!price) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                 <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/prices">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Course Pricing
                        </Link>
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
    
    const course = await getCourseById(price.courseId);

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href={`/admin/dashboard/prices/${price.courseId}`}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Price History
                        </Link>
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

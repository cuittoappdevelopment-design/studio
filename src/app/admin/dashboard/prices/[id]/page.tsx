'use server';

import { getCourseById } from '../../courses/actions';
import { getPricesForCourse } from '../actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import AddCoursePriceForm from '@/components/admin/add-course-price-form';
import CoursePriceHistoryList from '@/components/admin/course-price-history-list';

export default async function ManageCoursePricePage({ params }: { params: { id: string } }) {
    const course = await getCourseById(params.id);
    const prices = await getPricesForCourse(params.id);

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
                            <Button asChild variant="outline">
                                <Link href="/admin/dashboard/prices">
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to Course Pricing
                                </Link>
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
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/prices">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Course Pricing
                        </Link>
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

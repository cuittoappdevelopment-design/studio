
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getCourses, type Course } from '../courses/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, Tag, BookCopy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

function PricesPageSkeleton() {
    return (
        <div className="space-y-8">
            <div className="mb-4">
                <Skeleton className="h-10 w-52" />
            </div>
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4 mt-2" />
            </div>
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-1/3" />
                    <Skeleton className="h-4 w-2/3 mt-2" />
                </CardHeader>
                <CardContent className="space-y-4">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}


export default function CoursePricesPage() {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const fetchedCourses = await getCourses();
            setCourses(fetchedCourses);
            setLoading(false);
        }
        fetchData();
    }, []);

    if (loading) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <PricesPageSkeleton />
                </div>
            </div>
        )
    }

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                 <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/courses">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Course Management
                        </Link>
                    </Button>
                </div>
                <div>
                    <h1 className="text-3xl font-bold font-headline">Course Pricing</h1>
                    <p className="text-muted-foreground mt-1">
                        Select a course to view its price history and set new prices.
                    </p>
                </div>
                
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <BookCopy className="h-6 w-6" />
                            Select a Course
                        </CardTitle>
                        <CardDescription>
                            Choose a course to manage its pricing.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {courses.length > 0 ? (
                            <div className="space-y-4">
                                {courses.map(course => (
                                   <div key={course.id} className="flex items-center justify-between p-4 border rounded-lg gap-4">
                                        <div className="flex items-center gap-4 flex-grow">
                                            <Tag className="h-6 w-6 text-primary" />
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <p className="font-semibold">{course.name}</p>
                                                    {course.courseCode && <Badge variant="secondary">{course.courseCode}</Badge>}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <Button asChild variant="outline" size="sm">
                                                <Link href={`/admin/dashboard/prices/${course.id}`}>
                                                    Manage Prices <ArrowRight className="ml-2 h-4 w-4" />
                                                </Link>
                                            </Button>
                                        </div>
                                   </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-12 text-muted-foreground">
                                <p>No courses have been created yet.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

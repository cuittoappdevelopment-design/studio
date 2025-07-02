'use server';

import { getCourses, type Course } from '../courses/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, DollarSign, BookCopy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default async function CoursePricesPage() {
    const courses = await getCourses();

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
                                            <DollarSign className="h-6 w-6 text-primary" />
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

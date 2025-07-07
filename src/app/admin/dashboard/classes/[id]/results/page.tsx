
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { getClassById } from '../../actions';
import { getCourseById } from '../../../courses/actions';
import { getResultsForClass } from './actions';
import CaptureResultsForm from '@/components/admin/capture-results-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { isAfter, parseISO, endOfDay, format } from 'date-fns';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import type { ClassData } from '../../actions';
import type { Course } from '../../../courses/actions';
import type { SavedResult } from './actions';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-48" />
            <div>
                <div className="flex items-center gap-4">
                    <Skeleton className="h-9 w-1/3" />
                </div>
                 <div className="flex items-center gap-2 mt-1">
                    <Skeleton className="h-6 w-24" />
                    <Skeleton className="h-5 w-48" />
                </div>
            </div>
            <div className="space-y-6">
                <div className="space-y-2 max-w-sm">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-10 w-full" />
                </div>
            </div>
        </div>
    )
}

export default function CaptureResultsPage() {
    const params = useParams();
    const id = typeof params.id === 'string' ? params.id : '';
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [classData, setClassData] = useState<ClassData | null>(null);
    const [course, setCourse] = useState<Course | null>(null);
    const [savedResults, setSavedResults] = useState<Record<string, SavedResult>>({});
    const [selectedStudentId, setSelectedStudentId] = useState<string>('');

    // Function to fetch just the results, can be called to refresh
    const fetchResults = useCallback(async () => {
        if (!id) return;
        try {
            const fetchedSavedResults = await getResultsForClass(id);
            setSavedResults(fetchedSavedResults);
        } catch (e) {
            console.error('Error refreshing results:', e);
            setError('Failed to refresh results.');
        }
    }, [id]);
    
    useEffect(() => {
        async function fetchData() {
            if (!id) {
                setError('Class ID is missing.');
                setLoading(false);
                return;
            }

            try {
                const fetchedClassData = await getClassById(id);
                if (!fetchedClassData) {
                    setError('Class not found.');
                    setLoading(false);
                    return;
                }
                setClassData(fetchedClassData);

                const now = new Date();
                const end = endOfDay(parseISO(fetchedClassData.endDate));
                if (!isAfter(now, end)) {
                    setError('Results can only be captured for classes that have been completed.');
                    setLoading(false);
                    return;
                }

                const fetchedCourse = await getCourseById(fetchedClassData.courseId);
                if (!fetchedCourse) {
                    setError('Course data for this class is missing.');
                    setLoading(false);
                    return;
                }
                setCourse(fetchedCourse);
                
                // Initial fetch of results
                await fetchResults();
                
            } catch (e) {
                console.error(e);
                setError('An error occurred while fetching data.');
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, [id, fetchResults]);


    if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-7xl mx-auto">
                <PageSkeleton />
            </div>
        );
    }

    if (error) {
         return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
                <Button asChild variant="outline" className="mt-4">
                    <Link href={`/admin/dashboard/classes/${id}`}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Class Management
                    </Link>
                </Button>
            </div>
        );
    }
    
    if (!classData || !course) {
        // This case should be covered by the error state, but as a fallback.
        return null;
    }
    
    if (classData.enrolledStudents.length === 0) {
         return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <Card>
                    <CardHeader>
                        <CardTitle>No Students Enrolled</CardTitle>
                        <CardDescription>There are no students in this class to capture results for.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild variant="outline" className="mt-4">
                            <Link href={`/admin/dashboard/classes/${classData.id}`}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Class Management
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    const selectedStudent = classData.enrolledStudents.find(s => s.studentId === selectedStudentId);

    const totalStudents = classData.enrolledStudents.length;
    const totalCaptured = classData.enrolledStudents.filter(student => {
        const studentResults = savedResults[student.studentId];
        return studentResults && Object.keys(studentResults.modules || {}).length > 0;
    }).length;

    const allResultsCaptured = totalStudents > 0 && totalCaptured === totalStudents;

    let lastCaptureDate: string | null = null;
    if (allResultsCaptured) {
        const captureDates = Object.values(savedResults)
            .map(r => r.updatedAt ? parseISO(r.updatedAt) : null)
            .filter((d): d is Date => d !== null);
        
        if (captureDates.length > 0) {
            const latestDate = new Date(Math.max(...captureDates.map(d => d.getTime())));
            lastCaptureDate = format(latestDate, 'PPP');
        }
    }


    return (
        <div className="p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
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
                        <h1 className="text-3xl font-bold font-headline">Capture Module Results</h1>
                    </div>
                     <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-base">#{classData.classIdNumber}</Badge>
                        <p className="text-muted-foreground">{classData.courseName}</p>
                    </div>
                </div>

                <div className="space-y-6">
                    {allResultsCaptured && lastCaptureDate && (
                        <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
                            <CheckCircle className="h-4 w-4" />
                            <AlertTitle>All Results Captured!</AlertTitle>
                            <AlertDescription>
                                All results for this class were captured. Last update on {lastCaptureDate}.
                            </AlertDescription>
                        </Alert>
                    )}
                    <div className="space-y-2 max-w-sm">
                        <div className="flex justify-between items-center">
                            <Label htmlFor="student-select">Select Student</Label>
                            <span className="text-sm text-muted-foreground font-medium">
                                {totalCaptured} / {totalStudents} Captured
                            </span>
                        </div>
                        <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                            <SelectTrigger id="student-select">
                                <SelectValue placeholder="Select a student to capture marks..." />
                            </SelectTrigger>
                            <SelectContent>
                                {classData.enrolledStudents.map(student => {
                                    const hasResults = savedResults[student.studentId] && Object.keys(savedResults[student.studentId].modules || {}).length > 0;
                                    return (
                                        <SelectItem key={student.studentId} value={student.studentId}>
                                            <div className="flex items-center justify-between w-full">
                                                <span>{student.studentName} ({student.studentNumber})</span>
                                                {hasResults && (
                                                    <span className="flex items-center gap-1.5 text-green-600 ml-2">
                                                        <CheckCircle className="h-4 w-4" />
                                                        <span className="text-xs font-medium">Captured</span>
                                                    </span>
                                                )}
                                            </div>
                                        </SelectItem>
                                    );
                                })}
                            </SelectContent>
                        </Select>
                    </div>

                    {selectedStudent && (
                        <CaptureResultsForm 
                            classData={classData} 
                            course={course}
                            savedResults={savedResults}
                            student={selectedStudent}
                            key={selectedStudent.studentId}
                            onSaveSuccess={fetchResults}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

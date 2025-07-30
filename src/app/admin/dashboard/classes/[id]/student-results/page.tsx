'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getClassById, type ClassData, type EnrolledStudent } from '../../actions';
import { getCourseById, type Course } from '../../../courses/actions';
import { getResultsForClass, type SavedResult } from '../results/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, AlertCircle, UserCheck } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { isAfter, parseISO, endOfDay } from 'date-fns';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';
import StudentResultsList from '@/components/admin/student-results-list';
import { Skeleton } from '@/components/ui/skeleton';
import type { CompanyDetails } from '@/app/admin/dashboard/company/actions';

// Helper functions
const calculateModuleAverage = (finalMark?: number, practicalMark?: number): number | null => {
    const marks = [];
    if (finalMark !== undefined && finalMark !== null) marks.push(finalMark);
    if (practicalMark !== undefined && practicalMark !== null) marks.push(practicalMark);
    if (marks.length === 0) return null;
    const sum = marks.reduce((acc, mark) => acc + mark, 0);
    return sum / marks.length;
};

const calculateStudentAverage = (
    studentId: string,
    courseModules: Course['modules'],
    savedResults: Record<string, SavedResult>
): number | null => {
    const studentSavedResults = savedResults[studentId];
    if (!studentSavedResults || !courseModules || courseModules.length === 0) return null;

    const moduleAverages = courseModules.map(module => {
        const moduleResult = studentSavedResults.modules?.[module.id];
        if (!moduleResult) return null;
        return calculateModuleAverage(moduleResult.finalMark, moduleResult.practicalMark);
    }).filter((avg): avg is number => avg !== null);

    if (moduleAverages.length === 0) return null;

    const sum = moduleAverages.reduce((acc, avg) => acc + avg, 0);
    return sum / moduleAverages.length;
};


const calculateAllModuleAverages = (
    enrolledStudents: EnrolledStudent[],
    courseModules: Course['modules'],
    savedResults: Record<string, SavedResult>
): Record<string, number | null> => {
    const averages: Record<string, number | null> = {};
    (courseModules || []).forEach(module => {
        const moduleMarks = enrolledStudents
            .map(student => {
                const studentModuleResult = savedResults[student.studentId]?.modules?.[module.id];
                if (!studentModuleResult) return null;
                return calculateModuleAverage(studentModuleResult.finalMark, studentModuleResult.practicalMark);
            })
            .filter((avg): avg is number => avg !== null);

        if (moduleMarks.length === 0) {
            averages[module.id] = null;
        } else {
            const sum = moduleMarks.reduce((acc, mark) => acc + mark, 0);
            averages[module.id] = sum / moduleMarks.length;
        }
    });
    return averages;
};

type PageData = {
    classData: ClassData;
    course: Course;
    savedResults: Record<string, SavedResult>;
    companyDetails: CompanyDetails | null;
    classModuleAverages: Record<string, number | null>;
    studentRanks: Map<string, number>;
    totalRankedStudents: number;
}

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-[400px] w-full" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

export default function StudentResultsPage() {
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
                    throw new Error('Statements of results are only available for classes that have been completed.');
                }

                const course = await getCourseById(classData.courseId);
                if (!course) {
                    throw new Error('Course not found for this class.');
                }
                
                const savedResults = await getResultsForClass(classData.id);
                const companyDetails = await getCompanyDetails();
                
                const classModuleAverages = calculateAllModuleAverages(classData.enrolledStudents, course.modules || [], savedResults);

                // Calculate student ranks
                const studentAverages = classData.enrolledStudents
                    .map(student => ({
                        studentId: student.studentId,
                        average: calculateStudentAverage(student.studentId, course.modules || [], savedResults),
                    }))
                    .filter(item => item.average !== null) as { studentId: string; average: number }[];

                studentAverages.sort((a, b) => b.average - a.average);

                const studentRanks = new Map<string, number>();
                if (studentAverages.length > 0) {
                    let rank = 1;
                    studentRanks.set(studentAverages[0].studentId, rank);
                    for (let i = 1; i < studentAverages.length; i++) {
                        if (studentAverages[i].average < studentAverages[i - 1].average) {
                            rank = i + 1;
                        }
                        studentRanks.set(studentAverages[i].studentId, rank);
                    }
                }
                const totalRankedStudents = studentAverages.length;
                
                setPageData({
                    classData,
                    course,
                    savedResults,
                    companyDetails,
                    classModuleAverages,
                    studentRanks,
                    totalRankedStudents,
                });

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
            <div className="p-4 md:p-8 bg-muted/20 min-h-screen">
                <div className="max-w-4xl mx-auto space-y-8">
                    <PageSkeleton />
                </div>
            </div>
        );
    }
    
    if (error || !pageData) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <Button variant="outline" onClick={() => router.back()} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><AlertCircle /> Error</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p>{error}</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const { classData, course, companyDetails, savedResults, classModuleAverages, studentRanks, totalRankedStudents } = pageData;

    return (
        <div className="p-4 md:p-8 bg-muted/20 min-h-screen">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4 print:hidden">
                    <div className="space-y-2">
                        <Button variant="outline" size="sm" onClick={() => router.back()}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back
                        </Button>
                        <h1 className="text-3xl font-bold font-headline flex items-center gap-2">
                            <UserCheck className="h-8 w-8" />
                            Statements of Results
                        </h1>
                        <p className="text-muted-foreground">
                            For class #{classData.classIdNumber} - {classData.courseName}
                        </p>
                    </div>
                </div>
                
                {classData.enrolledStudents.length === 0 ? (
                    <Card>
                        <CardContent className="p-8 text-center text-muted-foreground">
                            No students were enrolled in this class to generate statements for.
                        </CardContent>
                    </Card>
                ) : (
                    <StudentResultsList
                        classData={classData}
                        course={course}
                        companyDetails={companyDetails}
                        savedResults={savedResults}
                        classModuleAverages={classModuleAverages}
                        studentRanks={studentRanks}
                        totalRankedStudents={totalRankedStudents}
                    />
                )}
            </div>
        </div>
    );
}

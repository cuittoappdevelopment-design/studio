
'use server';

import { getClassById, type ClassData, type EnrolledStudent } from '../../actions';
import { getCourseById, type Course } from '../../../courses/actions';
import { getResultsForClass, type SavedResult } from '../results/actions';
import StudentResultStatement from '@/components/admin/student-result-statement';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, AlertCircle, Printer, UserCheck } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { isAfter, parseISO, endOfDay } from 'date-fns';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';
import PrintAllButton from '@/components/admin/print-all-button';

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


export default async function StudentResultsPage({ params }: { params: { id: string }}) {
    if (!params.id) {
        return <div>Invalid class ID.</div>;
    }
    
    const classData = await getClassById(params.id);
    
    if (!classData) {
        return (
            <div className="p-4 md:p-8 max-w-7xl mx-auto">
                 <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href={`/admin/dashboard/classes`}>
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
                    <AlertDescription>Statements of results are only available for classes that have been completed.</AlertDescription>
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
    if (!course) {
        return <div className="p-4 md:p-8 max-w-4xl mx-auto"><Alert variant="destructive"><AlertTitle>Course not found for this class.</AlertTitle></Alert></div>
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
            // If the current student's average is lower than the previous one, the rank increases.
            // Otherwise, they get the same rank (handling ties).
            if (studentAverages[i].average < studentAverages[i - 1].average) {
                rank = i + 1;
            }
            studentRanks.set(studentAverages[i].studentId, rank);
        }
    }
    const totalRankedStudents = studentAverages.length;

    return (
        <div className="p-4 md:p-8 bg-muted/20 min-h-screen">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4 print:hidden">
                    <div className="space-y-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href={`/admin/dashboard/classes/${classData.id}`}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Class Management
                            </Link>
                        </Button>
                        <h1 className="text-3xl font-bold font-headline flex items-center gap-2">
                            <UserCheck className="h-8 w-8" />
                            Statements of Results
                        </h1>
                        <p className="text-muted-foreground">
                            For class #{classData.classIdNumber} - {classData.courseName}
                        </p>
                    </div>
                    <PrintAllButton />
                </div>
                
                {classData.enrolledStudents.length === 0 ? (
                    <Card>
                        <CardContent className="p-8 text-center text-muted-foreground">
                            No students were enrolled in this class to generate statements for.
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-8">
                        {classData.enrolledStudents.map(student => {
                            const studentResults = savedResults[student.studentId];
                            if (!studentResults) return null;

                            return (
                                <StudentResultStatement
                                    key={student.studentId}
                                    student={student}
                                    classData={classData}
                                    course={course}
                                    companyDetails={companyDetails}
                                    studentResults={studentResults}
                                    classModuleAverages={classModuleAverages}
                                    studentRank={studentRanks.get(student.studentId)}
                                    totalRankedStudents={totalRankedStudents}
                                />
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

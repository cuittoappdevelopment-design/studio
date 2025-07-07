'use client';

import { useActionState, useState, useMemo } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { saveResults, type ResultsSaveState, type SavedResult } from '@/app/admin/dashboard/classes/[id]/results/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving All Results...
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save All Results
        </>
      )}
    </Button>
  );
}

const initialState: ResultsSaveState = {
  message: null,
  error: null,
};

type FormProps = {
    classData: ClassData;
    course: Course;
    savedResults: Record<string, SavedResult>;
}

const calculateModuleAverage = (finalMarkStr: string | number, practicalMarkStr: string | number): string => {
    const finalMark = parseFloat(String(finalMarkStr));
    const practicalMark = parseFloat(String(practicalMarkStr));

    const marks = [];
    if (!isNaN(finalMark) && finalMark >= 0 && finalMark <= 100) marks.push(finalMark);
    if (!isNaN(practicalMark) && practicalMark >= 0 && practicalMark <= 100) marks.push(practicalMark);

    if (marks.length === 0) return 'N/A';
    
    const sum = marks.reduce((acc, mark) => acc + mark, 0);
    const average = sum / marks.length;
    return average.toFixed(2);
};

const calculateStudentAverage = (moduleMarks: Record<string, { finalMark: string | number; practicalMark: string | number }>): string => {
    const moduleAverages = Object.values(moduleMarks).map(marks => {
        const avg = calculateModuleAverage(marks.finalMark, marks.practicalMark);
        return avg !== 'N/A' ? parseFloat(avg) : null;
    }).filter(avg => avg !== null) as number[];
    
    if (moduleAverages.length === 0) return 'N/A';

    const sum = moduleAverages.reduce((acc, avg) => acc + avg, 0);
    const totalAverage = sum / moduleAverages.length;
    return totalAverage.toFixed(2);
};

const calculateMarkTypeAverage = (moduleMarks: Record<string, { finalMark: string | number; practicalMark: string | number }>, markType: 'finalMark' | 'practicalMark'): string => {
    const marksList = Object.values(moduleMarks)
        .map(marks => {
            const markValue = parseFloat(String(marks[markType]));
            return !isNaN(markValue) && markValue >= 0 && markValue <= 100 ? markValue : null;
        })
        .filter(mark => mark !== null) as number[];

    if (marksList.length === 0) return 'N/A';

    const sum = marksList.reduce((acc, mark) => acc + mark, 0);
    const average = sum / marksList.length;
    return average.toFixed(2);
};


export default function CaptureResultsForm({ classData, course, savedResults }: FormProps) {
    const saveAction = saveResults.bind(null, classData.id, course.modules || []);
    const [state, formAction] = useActionState(saveAction, initialState);

    const [marks, setMarks] = useState<Record<string, Record<string, { finalMark: string | number, practicalMark: string | number }>>>(() => {
        const initialMarks: Record<string, Record<string, { finalMark: string | number, practicalMark: string | number }>> = {};
        classData.enrolledStudents.forEach(student => {
            initialMarks[student.studentId] = {};
            const studentSavedResults = savedResults[student.studentId];

            (course.modules || []).forEach(module => {
                 initialMarks[student.studentId][module.id] = {
                     finalMark: studentSavedResults?.modules?.[module.id]?.finalMark ?? '',
                     practicalMark: studentSavedResults?.modules?.[module.id]?.practicalMark ?? '',
                 };
            });
        });
        return initialMarks;
    });

    const handleMarkChange = (studentId: string, moduleId: string, markType: 'finalMark' | 'practicalMark', value: string) => {
        setMarks(prev => ({
            ...prev,
            [studentId]: {
                ...prev[studentId],
                [moduleId]: {
                    ...prev[studentId][moduleId],
                    [markType]: value,
                }
            }
        }));
    };
    
    if (classData.enrolledStudents.length === 0) {
         return (
            <Card>
                <CardHeader>
                    <CardTitle>No Students</CardTitle>
                    <CardDescription>There are no students enrolled in this class.</CardDescription>
                </CardHeader>
            </Card>
        );
    }
    
    if (!course.modules || course.modules.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>No Modules</CardTitle>
                    <CardDescription>This course has no modules. Please add modules to the course to capture results.</CardDescription>
                </CardHeader>
            </Card>
        );
    }

    return (
        <form action={formAction} className="space-y-6">
             {state?.error && (
                <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{state.error}</AlertDescription>
                </Alert>
            )}
            {state?.message && (
                <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
                <CheckCircle className="h-4 w-4" />
                <AlertTitle>Success</AlertTitle>
                <AlertDescription>{state.message}</AlertDescription>
                </Alert>
            )}
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {classData.enrolledStudents.map(student => {
                    const studentMarks = marks[student.studentId] || {};
                    const finalMarksAverage = calculateMarkTypeAverage(studentMarks, 'finalMark');
                    const practicalMarksAverage = calculateMarkTypeAverage(studentMarks, 'practicalMark');
                    const studentAverage = calculateStudentAverage(studentMarks);

                    return (
                        <Card key={student.studentId}>
                            <CardHeader>
                                <CardTitle>{student.studentName}</CardTitle>
                                <CardDescription>{student.studentNumber}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Module</TableHead>
                                            <TableHead className="text-center w-[100px]">Final Mark</TableHead>
                                            <TableHead className="text-center w-[100px]">Practical Mark</TableHead>
                                            <TableHead className="text-center w-[80px]">Average</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {course.modules?.map(module => {
                                            const moduleMarks = studentMarks[module.id] || { finalMark: '', practicalMark: '' };
                                            const moduleAverage = calculateModuleAverage(moduleMarks.finalMark, moduleMarks.practicalMark);
                                            return (
                                                <TableRow key={module.id}>
                                                    <TableCell className="font-medium text-sm">{module.name}</TableCell>
                                                    <TableCell className="text-right">
                                                        <Input
                                                            type="number"
                                                            name={`results[${student.studentId}][${module.id}][finalMark]`}
                                                            value={moduleMarks.finalMark}
                                                            onChange={(e) => handleMarkChange(student.studentId, module.id, 'finalMark', e.target.value)}
                                                            className="w-20 text-center mx-auto"
                                                            min="0" max="100" step="0.01" placeholder="-"
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Input
                                                            type="number"
                                                            name={`results[${student.studentId}][${module.id}][practicalMark]`}
                                                            value={moduleMarks.practicalMark}
                                                            onChange={(e) => handleMarkChange(student.studentId, module.id, 'practicalMark', e.target.value)}
                                                            className="w-20 text-center mx-auto"
                                                            min="0" max="100" step="0.01" placeholder="-"
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-center font-mono font-semibold">
                                                        <span className={cn(parseFloat(moduleAverage) < 50 && 'text-destructive', parseFloat(moduleAverage) >= 50 && 'text-green-600')}>
                                                            {moduleAverage}
                                                        </span>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                                
                                <div className="pt-4 border-t space-y-2">
                                     <div className="flex justify-end items-center gap-4">
                                        <span className="font-semibold">Final Marks Average:</span>
                                        <span className={cn('text-lg font-semibold font-mono', parseFloat(finalMarksAverage) < 50 && 'text-destructive', parseFloat(finalMarksAverage) >= 50 && 'text-green-600')}>
                                            {finalMarksAverage}
                                        </span>
                                    </div>
                                    <div className="flex justify-end items-center gap-4">
                                        <span className="font-semibold">Practical Marks Average:</span>
                                        <span className={cn('text-lg font-semibold font-mono', parseFloat(practicalMarksAverage) < 50 && 'text-destructive', parseFloat(practicalMarksAverage) >= 50 && 'text-green-600')}>
                                            {practicalMarksAverage}
                                        </span>
                                    </div>
                                    <div className="flex justify-end items-center gap-4 pt-2 border-t">
                                        <span className="font-bold">Overall Student Average:</span>
                                        <span className={cn('text-xl font-bold font-mono', parseFloat(studentAverage) < 50 && 'text-destructive', parseFloat(studentAverage) >= 50 && 'text-green-600')}>
                                            {studentAverage}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="flex justify-end pt-4">
                <SubmitButton />
            </div>
        </form>
    );
}

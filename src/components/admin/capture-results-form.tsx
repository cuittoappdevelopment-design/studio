'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { saveResults, type ResultsSaveState, type SavedResult } from '@/app/admin/dashboard/classes/[id]/results/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course, Module } from '@/app/admin/dashboard/courses/actions';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving Results...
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

const calculateAverage = (studentMarks: Record<string, number | string>) => {
    const numericMarks = Object.values(studentMarks)
        .map(mark => parseFloat(String(mark)))
        .filter(mark => !isNaN(mark) && mark >= 0 && mark <= 100);

    if (numericMarks.length === 0) {
        return 'N/A';
    }

    const sum = numericMarks.reduce((acc, mark) => acc + mark, 0);
    const average = sum / numericMarks.length;
    return average.toFixed(2);
};

export default function CaptureResultsForm({ classData, course, savedResults }: FormProps) {
    const saveAction = saveResults.bind(null, classData.id, course.modules || []);
    const [state, formAction] = useActionState(saveAction, initialState);

    const [marks, setMarks] = useState<Record<string, Record<string, number | string>>>(() => {
        const initialMarks: Record<string, Record<string, number | string>> = {};
        classData.enrolledStudents.forEach(student => {
            initialMarks[student.studentId] = {};
            const studentSavedResults = savedResults[student.studentId];

            (course.modules || []).forEach(module => {
                 initialMarks[student.studentId][module.id] = studentSavedResults?.modules?.[module.id]?.mark ?? '';
            });

            initialMarks[student.studentId]['finalAssessment'] = studentSavedResults?.finalAssessment ?? '';
            initialMarks[student.studentId]['practicalAssessment'] = studentSavedResults?.practicalAssessment ?? '';
        });
        return initialMarks;
    });

    const handleMarkChange = (studentId: string, field: string, value: string) => {
        setMarks(prev => ({
            ...prev,
            [studentId]: {
                ...prev[studentId],
                [field]: value,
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
    
    const allItems: (Module | {id: string; name: string})[] = [
        ...(course.modules || []),
        { id: 'finalAssessment', name: 'Final Assessment' },
        { id: 'practicalAssessment', name: 'Practical Assessment' },
    ];
    
    const students = classData.enrolledStudents;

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

            <Card>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table className="min-w-full">
                            <TableHeader className="sticky top-0 bg-background z-20">
                                <TableRow>
                                    <TableHead className="w-[250px] sticky left-0 bg-background z-30">Module / Assessment</TableHead>
                                    {students.map(student => (
                                        <TableHead key={student.studentId} className="w-[150px] text-center">
                                            {student.studentName}
                                            <span className="block text-xs font-normal text-muted-foreground">{student.studentNumber}</span>
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {allItems.map(item => {
                                    const isBold = item.id === 'finalAssessment' || item.id === 'practicalAssessment';
                                    return (
                                        <TableRow key={item.id}>
                                            <TableCell className={cn("font-medium sticky left-0 bg-background z-10", isBold && "font-semibold")}>
                                                {item.name}
                                            </TableCell>
                                            {students.map(student => (
                                                <TableCell key={student.studentId} className="text-center">
                                                    <Input
                                                        id={`mark-${student.studentId}-${item.id}`}
                                                        type="number"
                                                        name={`results[${student.studentId}][${item.id}]`}
                                                        value={marks[student.studentId]?.[item.id] ?? ''}
                                                        onChange={(e) => handleMarkChange(student.studentId, item.id, e.target.value)}
                                                        className="w-24 text-center mx-auto"
                                                        min="0"
                                                        max="100"
                                                        step="0.01"
                                                        placeholder="-"
                                                    />
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    );
                                })}
                                {/* Average Row */}
                                <TableRow className="bg-muted hover:bg-muted">
                                    <TableCell className="font-bold sticky left-0 bg-muted z-10">Average</TableCell>
                                    {students.map(student => {
                                        const studentMarks = marks[student.studentId] || {};
                                        const average = calculateAverage(studentMarks);
                                        return (
                                            <TableCell key={student.studentId} className="text-center">
                                                <span className={cn('text-lg font-bold font-mono', parseFloat(average) < 50 && 'text-destructive', parseFloat(average) >= 50 && 'text-green-600')}>
                                                    {average}
                                                </span>
                                            </TableCell>
                                        );
                                    })}
                                </TableRow>
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <div className="flex justify-end pt-4">
                <SubmitButton />
            </div>
        </form>
    );
}

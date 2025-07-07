'use client';

import { useActionState, useState } from 'react';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '../ui/table';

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

const calculateAverage = (marks: Record<string, number | string>) => {
    const numericMarks = Object.values(marks)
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
                    const average = calculateAverage(studentMarks);

                    return (
                        <Card key={student.studentId}>
                            <CardHeader>
                                <CardTitle>{student.studentName}</CardTitle>
                                <CardDescription>{student.studentNumber}</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Module / Assessment</TableHead>
                                            <TableHead className="text-right w-[120px]">Mark (%)</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {(course.modules || []).map(module => (
                                            <TableRow key={module.id}>
                                                <TableCell className="font-medium">{module.name}</TableCell>
                                                <TableCell className="text-right">
                                                    <Input
                                                        type="number"
                                                        name={`results[${student.studentId}][${module.id}]`}
                                                        value={studentMarks[module.id] ?? ''}
                                                        onChange={(e) => handleMarkChange(student.studentId, module.id, e.target.value)}
                                                        className="w-24 text-right ml-auto"
                                                        min="0"
                                                        max="100"
                                                        step="0.01"
                                                        placeholder="-"
                                                    />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        <TableRow>
                                            <TableCell className="font-semibold">Final Assessment</TableCell>
                                             <TableCell className="text-right">
                                                <Input
                                                    type="number"
                                                    name={`results[${student.studentId}][finalAssessment]`}
                                                    value={studentMarks['finalAssessment'] ?? ''}
                                                    onChange={(e) => handleMarkChange(student.studentId, 'finalAssessment', e.target.value)}
                                                    className="w-24 text-right ml-auto"
                                                    min="0"
                                                    max="100"
                                                    step="0.01"
                                                    placeholder="-"
                                                />
                                            </TableCell>
                                        </TableRow>
                                        <TableRow>
                                            <TableCell className="font-semibold">Practical Assessment</TableCell>
                                             <TableCell className="text-right">
                                                <Input
                                                    type="number"
                                                    name={`results[${student.studentId}][practicalAssessment]`}
                                                     value={studentMarks['practicalAssessment'] ?? ''}
                                                    onChange={(e) => handleMarkChange(student.studentId, 'practicalAssessment', e.target.value)}
                                                    className="w-24 text-right ml-auto"
                                                    min="0"
                                                    max="100"
                                                    step="0.01"
                                                    placeholder="-"
                                                />
                                            </TableCell>
                                        </TableRow>
                                    </TableBody>
                                    <TableFooter>
                                        <TableRow className="bg-muted hover:bg-muted">
                                            <TableHead className="font-bold">Average</TableHead>
                                            <TableHead className="text-right">
                                                <span className={cn('text-lg font-bold font-mono', parseFloat(average) < 50 && 'text-destructive', parseFloat(average) >= 50 && 'text-green-600')}>
                                                    {average}
                                                </span>
                                            </TableHead>
                                        </TableRow>
                                    </TableFooter>
                                </Table>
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

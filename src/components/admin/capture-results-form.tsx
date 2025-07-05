'use client';

import { useActionState, useState, useEffect } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { saveResults, type ResultsSaveState, type SavedResult } from '@/app/admin/dashboard/classes/[id]/results/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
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
    savedResults: Record<string, SavedResult['results']>;
}

export default function CaptureResultsForm({ classData, course, savedResults }: FormProps) {
    const saveAction = saveResults.bind(null, classData.id, course.modules || []);
    const [state, formAction] = useActionState(saveAction, initialState);

    const [marks, setMarks] = useState<Record<string, Record<string, number | string>>>(() => {
        const initialMarks: Record<string, Record<string, number | string>> = {};
        classData.enrolledStudents.forEach(student => {
            initialMarks[student.studentId] = {};
            (course.modules || []).forEach(module => {
                 initialMarks[student.studentId][module.id] = savedResults[student.studentId]?.[module.id]?.mark ?? '';
            });
        });
        return initialMarks;
    });

    const handleMarkChange = (studentId: string, moduleId: string, value: string) => {
        setMarks(prev => ({
            ...prev,
            [studentId]: {
                ...prev[studentId],
                [moduleId]: value,
            }
        }));
    };
    
    const modules = course.modules || [];

    if (modules.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>No Modules</CardTitle>
                    <CardDescription>This course has no modules set up. Results cannot be captured.</CardDescription>
                </CardHeader>
            </Card>
        );
    }
    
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
        <Card>
            <form action={formAction}>
                <CardHeader>
                    <CardTitle>Enter Marks</CardTitle>
                    <CardDescription>Enter the final mark (out of 100) for each student and module. Leave blank if not applicable.</CardDescription>
                </CardHeader>
                <CardContent>
                     {state?.error && (
                        <Alert variant="destructive" className="mb-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{state.error}</AlertDescription>
                        </Alert>
                    )}
                    {state?.message && (
                        <Alert variant="default" className="mb-4 bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        <AlertTitle>Success</AlertTitle>
                        <AlertDescription>{state.message}</AlertDescription>
                        </Alert>
                    )}
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="min-w-[200px]">Student</TableHead>
                                    {modules.map(m => (
                                        <TableHead key={m.id} className="text-center min-w-[150px]">
                                            {m.name}
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {classData.enrolledStudents.map(student => {
                                    return (
                                        <TableRow key={student.studentId}>
                                            <TableCell className="font-medium">
                                                {student.studentName}
                                                <span className="text-sm text-muted-foreground block">{student.studentNumber}</span>
                                            </TableCell>
                                            {modules.map(m => (
                                                <TableCell key={m.id} className="text-center">
                                                    <Input 
                                                        type="number" 
                                                        name={`results[${student.studentId}][${m.id}]`}
                                                        value={marks[student.studentId]?.[m.id] ?? ''}
                                                        onChange={(e) => handleMarkChange(student.studentId, m.id, e.target.value)}
                                                        className="w-24 text-center mx-auto"
                                                        min="0"
                                                        max="100"
                                                        step="0.01"
                                                    />
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                <CardFooter>
                    <SubmitButton />
                </CardFooter>
            </form>
        </Card>
    )
}

'use client';

import { useActionState, useState, useEffect } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
                    <CardDescription>Enter the final mark (out of 100) for each student. Leave blank if not applicable.</CardDescription>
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
                    <div className="space-y-6">
                        {classData.enrolledStudents.map(student => {
                            const studentMarks = marks[student.studentId] || {};
                            const average = calculateAverage(studentMarks);
                            return (
                                <div key={student.studentId} className="border rounded-lg p-4">
                                    <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                                        <div>
                                            <h4 className="font-semibold text-lg">{student.studentName}</h4>
                                            <p className="text-sm text-muted-foreground">{student.studentNumber}</p>
                                        </div>
                                        <div className="text-right">
                                            <Label>Average</Label>
                                            <p className={cn(
                                                "font-bold font-mono text-2xl",
                                                parseFloat(average) < 50 && 'text-destructive', 
                                                parseFloat(average) >= 50 && 'text-green-600'
                                            )}>
                                                {average}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        {modules.map(m => (
                                            <div key={m.id} className="flex items-center justify-between gap-4">
                                                <Label htmlFor={`mark-${student.studentId}-${m.id}`} className="flex-1">{m.name}</Label>
                                                <Input 
                                                    id={`mark-${student.studentId}-${m.id}`}
                                                    type="number" 
                                                    name={`results[${student.studentId}][${m.id}]`}
                                                    value={studentMarks[m.id] ?? ''}
                                                    onChange={(e) => handleMarkChange(student.studentId, m.id, e.target.value)}
                                                    className="w-28 text-center"
                                                    min="0"
                                                    max="100"
                                                    step="0.01"
                                                    placeholder="Mark"
                                                />
                                            </div>
                                        ))}
                                        <div className="flex items-center justify-between gap-4 pt-2 border-t mt-2">
                                            <Label htmlFor={`mark-${student.studentId}-final`} className="flex-1 font-medium">Final Assessment</Label>
                                            <Input 
                                                id={`mark-${student.studentId}-final`}
                                                type="number" 
                                                name={`results[${student.studentId}][finalAssessment]`}
                                                value={studentMarks['finalAssessment'] ?? ''}
                                                onChange={(e) => handleMarkChange(student.studentId, 'finalAssessment', e.target.value)}
                                                className="w-28 text-center"
                                                min="0"
                                                max="100"
                                                step="0.01"
                                                placeholder="Mark"
                                            />
                                        </div>
                                        <div className="flex items-center justify-between gap-4">
                                            <Label htmlFor={`mark-${student.studentId}-practical`} className="flex-1 font-medium">Practical Assessment</Label>
                                            <Input 
                                                id={`mark-${student.studentId}-practical`}
                                                type="number" 
                                                name={`results[${student.studentId}][practicalAssessment]`}
                                                value={studentMarks['practicalAssessment'] ?? ''}
                                                onChange={(e) => handleMarkChange(student.studentId, 'practicalAssessment', e.target.value)}
                                                className="w-28 text-center"
                                                min="0"
                                                max="100"
                                                step="0.01"
                                                placeholder="Mark"
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
                <CardFooter>
                    <SubmitButton />
                </CardFooter>
            </form>
        </Card>
    )
}

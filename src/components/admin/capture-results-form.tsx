'use client';

import { useActionState, useState } from 'react';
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
import { Separator } from '../ui/separator';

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

function StudentResultsCard({ student, course, initialMarks, onMarkChange }: { 
    student: ClassData['enrolledStudents'][0]; 
    course: Course;
    initialMarks: Record<string, string | number>;
    onMarkChange: (field: string, value: string) => void;
}) {
    const studentMarks = initialMarks || {};
    const average = calculateAverage(studentMarks);
    
    return (
        <Card key={student.studentId}>
            <CardHeader>
                <CardTitle>{student.studentName}</CardTitle>
                <CardDescription>{student.studentNumber}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {(course.modules || []).map(module => (
                    <div key={module.id} className="flex items-center justify-between gap-4">
                        <Label htmlFor={`mark-${student.studentId}-${module.id}`} className="flex-1">{module.name}</Label>
                        <Input
                            id={`mark-${student.studentId}-${module.id}`}
                            type="number"
                            name={`results[${student.studentId}][${module.id}]`}
                            value={studentMarks[module.id] ?? ''}
                            onChange={(e) => onMarkChange(module.id, e.target.value)}
                            className="w-28 text-center"
                            min="0"
                            max="100"
                            step="0.01"
                            placeholder="Mark"
                        />
                    </div>
                ))}
                 <Separator />
                 <div className="flex items-center justify-between gap-4">
                    <Label htmlFor={`mark-${student.studentId}-finalAssessment`} className="flex-1 font-semibold">Final Assessment</Label>
                    <Input
                        id={`mark-${student.studentId}-finalAssessment`}
                        type="number"
                        name={`results[${student.studentId}][finalAssessment]`}
                        value={studentMarks['finalAssessment'] ?? ''}
                        onChange={(e) => onMarkChange('finalAssessment', e.target.value)}
                        className="w-28 text-center"
                        min="0"
                        max="100"
                        step="0.01"
                        placeholder="Mark"
                    />
                </div>
                 <div className="flex items-center justify-between gap-4">
                    <Label htmlFor={`mark-${student.studentId}-practicalAssessment`} className="flex-1 font-semibold">Practical Assessment</Label>
                    <Input
                        id={`mark-${student.studentId}-practicalAssessment`}
                        type="number"
                        name={`results[${student.studentId}][practicalAssessment]`}
                        value={studentMarks['practicalAssessment'] ?? ''}
                        onChange={(e) => onMarkChange('practicalAssessment', e.target.value)}
                        className="w-28 text-center"
                        min="0"
                        max="100"
                        step="0.01"
                        placeholder="Mark"
                    />
                </div>
            </CardContent>
            <CardFooter className="bg-muted p-4 flex justify-end">
                <div className="text-lg font-bold flex items-center gap-2">
                    <span>Average:</span>
                    <span className={cn('font-mono', parseFloat(average) < 50 && 'text-destructive', parseFloat(average) >= 50 && 'text-green-600')}>
                        {average}
                    </span>
                </div>
            </CardFooter>
        </Card>
    )
}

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

            {classData.enrolledStudents.map(student => (
                <StudentResultsCard
                    key={student.studentId}
                    student={student}
                    course={course}
                    initialMarks={marks[student.studentId]}
                    onMarkChange={(field, value) => handleMarkChange(student.studentId, field, value)}
                />
            ))}
            
            <div className="flex justify-end pt-4">
                <SubmitButton />
            </div>
        </form>
    )
}

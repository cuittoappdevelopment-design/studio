
'use client';

import { useActionState, useState, useEffect } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, AlertCircle, CheckCircle, Calendar as CalendarIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { savePsiraSubmissions, type PsiraSubmissionState, type PsiraSubmission } from '@/app/admin/dashboard/classes/[id]/psira-submissions/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';

const initialState: PsiraSubmissionState = {
  message: null,
  error: null,
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving Submissions...
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save All Submissions
        </>
      )}
    </Button>
  );
}

type FormProps = {
    classData: ClassData;
    course: Course;
    savedSubmissions: Record<string, PsiraSubmission>;
}

export default function PsiraSubmissionsForm({ classData, course, savedSubmissions }: FormProps) {
    const studentsForAction = classData.enrolledStudents.map(s => ({ id: s.studentId, name: s.studentName, number: s.studentNumber }));
    const saveAction = savePsiraSubmissions.bind(null, classData.id, { id: course.id, name: course.name, courseCode: course.courseCode }, studentsForAction);
    const [state, formAction] = useActionState(saveAction, initialState);

    if (classData.enrolledStudents.length === 0) {
        return (
            <Card>
                <CardContent className="pt-6">
                    <p className="text-center text-muted-foreground">There are no students in this class to capture submissions for.</p>
                </CardContent>
            </Card>
        );
    }
    
    return (
        <form action={formAction} className="space-y-6">
             {state?.error && (
                <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>
            )}
            {state?.message && (
                <Alert variant="default" className="bg-green-50 border-green-200 text-green-800"><CheckCircle className="h-4 w-4" /><AlertTitle>Success</AlertTitle><AlertDescription>{state.message}</AlertDescription></Alert>
            )}
            
            <Card>
                <CardHeader>
                    <CardTitle>Student List</CardTitle>
                    <CardDescription>Enter the submission details for each student. Only rows with all fields filled will be saved.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>Submission Number</TableHead>
                                <TableHead>Amount Paid</TableHead>
                                <TableHead>Date Paid</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {classData.enrolledStudents.map(student => {
                                const submission = savedSubmissions[student.studentId];
                                return (
                                    <StudentSubmissionRow 
                                        key={student.studentId}
                                        student={student}
                                        submission={submission}
                                    />
                                );
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="justify-end">
                    <SubmitButton />
                </CardFooter>
            </Card>
        </form>
    );
}

function StudentSubmissionRow({ student, submission }: { student: ClassData['enrolledStudents'][0], submission?: PsiraSubmission }) {
    const [date, setDate] = useState<Date | undefined>(submission?.datePaid ? new Date(submission.datePaid) : undefined);

    return (
        <TableRow>
            <TableCell>
                <p className="font-medium">{student.studentName}</p>
                <p className="text-sm text-muted-foreground">{student.studentNumber}</p>
            </TableCell>
            <TableCell>
                 <Input 
                    name={`submissions[${student.studentId}][submissionNumber]`} 
                    defaultValue={submission?.submissionNumber ?? ''}
                    placeholder="Submission #"
                />
            </TableCell>
             <TableCell>
                 <Input 
                    name={`submissions[${student.studentId}][amountPaid]`} 
                    defaultValue={submission?.amountPaid ?? ''}
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                />
            </TableCell>
            <TableCell>
                 <Input type="hidden" name={`submissions[${student.studentId}][datePaid]`} value={date ? format(date, 'yyyy-MM-dd') : ''} />
                <Popover>
                    <PopoverTrigger asChild>
                    <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP") : <span>Pick a date</span>}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={date} onSelect={setDate} initialFocus /></PopoverContent>
                </Popover>
            </TableCell>
        </TableRow>
    )
}

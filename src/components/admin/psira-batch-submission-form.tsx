
'use client';

import { useActionState, useState, useEffect, useMemo } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, AlertCircle, CheckCircle, Calendar as CalendarIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { savePsiraBatchSubmission, type PsiraSubmissionState, type PsiraBatchSubmission } from '@/app/admin/dashboard/classes/[id]/psira-submissions/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import type { PsiraReportPrice } from '@/app/admin/dashboard/psira-prices/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const initialState: PsiraSubmissionState = {
  message: null,
  error: null,
};

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save Batch Submission
        </>
      )}
    </Button>
  );
}

type FormProps = {
    classData: ClassData;
    course: Course;
    savedSubmission: PsiraBatchSubmission | null;
    currentPsiraPrice: PsiraReportPrice | null;
    employees: UserData[];
}

export default function PsiraBatchSubmissionForm({ classData, course, savedSubmission, currentPsiraPrice, employees }: FormProps) {
    const saveAction = savePsiraBatchSubmission.bind(null);
    const [state, formAction] = useActionState(saveAction, initialState);

    // Form state
    const [pricePerStudent, setPricePerStudent] = useState(savedSubmission?.pricePerStudent ?? currentPsiraPrice?.price ?? 0);
    const [dateSubmitted, setDateSubmitted] = useState<Date | undefined>(
        savedSubmission?.dateSubmitted ? new Date(savedSubmission.dateSubmitted) : new Date()
    );
    const [submitter, setSubmitter] = useState<{ id: string, name: string } | null>(() => {
        if (savedSubmission) {
            return { id: savedSubmission.submittedById, name: savedSubmission.submittedByName };
        }
        return null;
    });

    const handleSubmitterChange = (employeeId: string) => {
        const selectedEmployee = employees.find(emp => emp.id === employeeId);
        if (selectedEmployee) {
            setSubmitter({ id: selectedEmployee.id, name: selectedEmployee.name });
        }
    };
    
    useEffect(() => {
        const email = localStorage.getItem('loggedInUserEmail');
        const role = localStorage.getItem('loggedInUserRole');
        if (email && !savedSubmission) {
            const loggedInEmployee = employees.find(e => e.email === email);
            if(loggedInEmployee) {
                setSubmitter({ id: loggedInEmployee.id, name: loggedInEmployee.name });
            }
        }
    }, [employees, savedSubmission]);
    
    const numberOfStudents = classData.enrolledStudents.length;
    const totalAmount = useMemo(() => {
        return numberOfStudents * pricePerStudent;
    }, [numberOfStudents, pricePerStudent]);
    
    return (
        <form action={formAction} className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Submission Details</CardTitle>
                    <CardDescription>Enter the PSIRA submission information for this class batch.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <input type="hidden" name="classId" value={classData.id} />
                    <input type="hidden" name="courseId" value={course.id} />
                    <input type="hidden" name="courseName" value={course.name} />
                    <input type="hidden" name="courseCode" value={course.courseCode || ''} />
                    <input type="hidden" name="classCode" value={classData.classCode} />
                    <input type="hidden" name="numberOfStudents" value={numberOfStudents} />
                    <input type="hidden" name="totalAmount" value={totalAmount} />
                    <input type="hidden" name="submittedById" value={submitter?.id || ''} />
                    <input type="hidden" name="submittedByName" value={submitter?.name || ''} />

                    {state?.error && (
                        <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>
                    )}
                    {state?.message && !state.error &&(
                        <Alert variant="default" className="bg-green-50 border-green-200 text-green-800"><CheckCircle className="h-4 w-4" /><AlertTitle>Success</AlertTitle><AlertDescription>{state.message}</AlertDescription></Alert>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="submissionNumber">PSIRA Submission Number</Label>
                            <Input id="submissionNumber" name="submissionNumber" defaultValue={savedSubmission?.submissionNumber} placeholder="e.g., PSIRA-12345" required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="dateSubmitted">Date Submitted</Label>
                            <Input type="hidden" name="dateSubmitted" value={dateSubmitted ? format(dateSubmitted, 'yyyy-MM-dd') : ''} />
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button id="dateSubmitted" variant={"outline"} className={cn("w-full justify-start text-left font-normal", !dateSubmitted && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {dateSubmitted ? format(dateSubmitted, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateSubmitted} onSelect={setDateSubmitted} initialFocus /></PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                            <Label>Number of Students</Label>
                            <Input value={numberOfStudents} disabled />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="pricePerStudent">Price per Student</Label>
                            <Input 
                                id="pricePerStudent" 
                                name="pricePerStudent" 
                                type="number" 
                                step="0.01" 
                                value={pricePerStudent}
                                onChange={(e) => setPricePerStudent(Number(e.target.value) || 0)}
                                required 
                            />
                        </div>
                         <div className="space-y-2">
                            <Label>Total Amount Due</Label>
                            <Input value={totalAmount.toFixed(2)} disabled />
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="submittedBy">Submitted By</Label>
                        <Select
                            value={submitter?.id}
                            onValueChange={handleSubmitterChange}
                            required
                        >
                            <SelectTrigger id="submittedBy">
                                <SelectValue placeholder="Select an employee..." />
                            </SelectTrigger>
                            <SelectContent>
                                {employees.map(employee => (
                                    <SelectItem key={employee.id} value={employee.id}>
                                        {employee.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                </CardContent>
                <CardFooter className="justify-end">
                    <SubmitButton disabled={!currentPsiraPrice || !submitter} />
                </CardFooter>
            </Card>
            {!currentPsiraPrice && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>No Active PSIRA Price</AlertTitle>
                    <AlertDescription>
                        There is no active price for PSIRA reports. Please set one in Course Management {'>'} PSIRA Report Prices before saving.
                    </AlertDescription>
                </Alert>
            )}
        </form>
    );
}

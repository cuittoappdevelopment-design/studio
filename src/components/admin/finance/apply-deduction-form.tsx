
'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, AlertCircle, CheckCircle, MinusCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { applyDeduction, type DeductionApplicationState } from '@/app/admin/dashboard/finance/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { MasterDeduction } from '@/app/admin/dashboard/settings/deductions/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '../../ui/textarea';

const initialState: DeductionApplicationState = {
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
          Applying...
        </>
      ) : (
        <>
          <MinusCircle className="mr-2 h-4 w-4" />
          Apply Deduction
        </>
      )}
    </Button>
  );
}

type ApplyDeductionFormProps = {
    students: UserData[];
    studentCreditMap: Map<string, number>;
    employees: UserData[];
    masterDeductions: MasterDeduction[];
};

export default function ApplyDeductionForm({ students, studentCreditMap, employees, masterDeductions }: ApplyDeductionFormProps) {
    const router = useRouter();
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction] = useActionState(applyDeduction, initialState);

    const [selectedStudentId, setSelectedStudentId] = useState('');
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [selectedDeductionId, setSelectedDeductionId] = useState('');

    useEffect(() => {
        if (state.message && !state.error) {
            router.push('/admin/dashboard/finance');
        }
    }, [state.message, state.error, router]);

    const creditBalance = useMemo(() => {
        return studentCreditMap.get(selectedStudentId) || 0;
    }, [selectedStudentId, studentCreditMap]);
    
    const deductionAmount = useMemo(() => {
        return masterDeductions.find(d => d.id === selectedDeductionId)?.amount || 0;
    }, [selectedDeductionId, masterDeductions]);

    const canApplyDeduction = creditBalance > 0 && deductionAmount > 0 && creditBalance >= deductionAmount;

    return (
        <Card>
            <form action={formAction} ref={formRef}>
                <CardHeader>
                    <CardTitle>Apply Student Deduction</CardTitle>
                    <CardDescription>
                        Select a student with a credit balance and a deduction type to apply to their account.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {state.error && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>}
                    
                    <input type="hidden" name="studentId" value={selectedStudentId} />
                    <input type="hidden" name="deductedById" value={selectedEmployeeId} />
                    <input type="hidden" name="deductionId" value={selectedDeductionId} />
                    
                    <div className="space-y-2">
                        <Label htmlFor="studentId_display">Student with Credit</Label>
                        <Select name="studentId_display" required value={selectedStudentId} onValueChange={setSelectedStudentId}>
                            <SelectTrigger id="studentId_display"><SelectValue placeholder="Select a student..." /></SelectTrigger>
                            <SelectContent>
                                {students.length > 0 ? (
                                    students.map(student => (
                                        <SelectItem key={student.id} value={student.id}>
                                            {student.name} ({student.studentNumber}) - Credit: R{(studentCreditMap.get(student.id) || 0).toFixed(2)}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <div className="p-4 text-center text-sm text-muted-foreground">No students with a credit balance found.</div>
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="deductionId_display">Deduction Type</Label>
                        <Select name="deductionId_display" required value={selectedDeductionId} onValueChange={setSelectedDeductionId}>
                            <SelectTrigger id="deductionId_display"><SelectValue placeholder="Select a deduction type..." /></SelectTrigger>
                            <SelectContent>
                                {masterDeductions.map(deduction => (
                                    <SelectItem key={deduction.id} value={deduction.id}>
                                        {deduction.name} - R{deduction.amount.toFixed(2)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="deductedById_display">Deducted By (Employee)</Label>
                        <Select name="deductedById_display" required value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
                            <SelectTrigger id="deductedById_display"><SelectValue placeholder="Select an employee..." /></SelectTrigger>
                            <SelectContent>
                                {employees.map(employee => ( <SelectItem key={employee.id} value={employee.id}>{employee.name}</SelectItem>))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Textarea id="notes" name="notes" placeholder="Reason for deduction if needed..." />
                    </div>

                    {!canApplyDeduction && selectedStudentId && selectedDeductionId && (
                         <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Cannot Apply Deduction</AlertTitle>
                            <AlertDescription>The student's credit balance of R{creditBalance.toFixed(2)} is less than the deduction amount of R{deductionAmount.toFixed(2)}.</AlertDescription>
                        </Alert>
                    )}

                </CardContent>
                <CardFooter>
                    <SubmitButton disabled={!selectedStudentId || !selectedEmployeeId || !selectedDeductionId || !canApplyDeduction} />
                </CardFooter>
            </form>
        </Card>
    );
}

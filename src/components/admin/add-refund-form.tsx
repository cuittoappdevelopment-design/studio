
'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, AlertCircle, CheckCircle, Undo2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { processRefund, type RefundActionState } from '@/app/admin/dashboard/finance/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { RefundDeduction } from '@/app/admin/dashboard/settings/refund-deductions/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '../ui/textarea';
import { Separator } from '../ui/separator';

const initialState: RefundActionState = {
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
          Processing...
        </>
      ) : (
        <>
          <Undo2 className="mr-2 h-4 w-4" />
          Process Refund
        </>
      )}
    </Button>
  );
}

type AddRefundFormProps = {
    students: UserData[];
    studentCreditMap: Map<string, number>;
    employees: UserData[];
    currentDeduction: RefundDeduction | null;
};

export default function AddRefundForm({ students, studentCreditMap, employees, currentDeduction }: AddRefundFormProps) {
    const router = useRouter();
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction] = useActionState(processRefund, initialState);

    const [selectedStudentId, setSelectedStudentId] = useState('');
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');

    useEffect(() => {
        if (state.message) {
            router.push('/admin/dashboard/finance/refund-history');
        }
    }, [state.message, router]);

    const creditBalance = useMemo(() => {
        return studentCreditMap.get(selectedStudentId) || 0;
    }, [selectedStudentId, studentCreditMap]);

    const { deductionAmount, finalRefundAmount, deductionReason } = useMemo(() => {
        const percentage = currentDeduction?.percentage || 0;
        const minimumAmount = currentDeduction?.minimumAmount || 0;

        if (creditBalance <= 0) {
            return { deductionAmount: 0, finalRefundAmount: 0, deductionReason: '' };
        }
        
        if (creditBalance < minimumAmount) {
             return { 
                deductionAmount: creditBalance,
                finalRefundAmount: 0,
                deductionReason: `Credit (${creditBalance.toFixed(2)}) is less than minimum deduction.`
            };
        }

        const calculatedByPercentage = (creditBalance * percentage) / 100;
        
        if (calculatedByPercentage < minimumAmount) {
            return {
                deductionAmount: minimumAmount,
                finalRefundAmount: creditBalance - minimumAmount,
                deductionReason: `Minimum deduction of ${minimumAmount.toFixed(2)} applied.`
            };
        }

        return {
            deductionAmount: calculatedByPercentage,
            finalRefundAmount: creditBalance - calculatedByPercentage,
            deductionReason: `Standard ${percentage}% deduction applied.`
        };

    }, [creditBalance, currentDeduction]);


    return (
        <Card>
            <form action={formAction} ref={formRef}>
                <CardHeader>
                    <CardTitle>Process Student Refund</CardTitle>
                    <CardDescription>
                        Select a student with a credit balance to process a refund.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {state.error && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>}
                    
                    {!currentDeduction && (
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>No Deduction Set</AlertTitle>
                            <AlertDescription>No active refund deduction found in settings. The deduction will be 0.</AlertDescription>
                        </Alert>
                    )}

                    <input type="hidden" name="studentId" value={selectedStudentId} />
                    <input type="hidden" name="refundedById" value={selectedEmployeeId} />
                    <input type="hidden" name="creditBalance" value={creditBalance} />
                    <input type="hidden" name="deductionPercentage" value={currentDeduction?.percentage || 0} />
                    <input type="hidden" name="deductionAmount" value={deductionAmount} />
                    <input type="hidden" name="refundAmount" value={finalRefundAmount} />

                    <div className="space-y-2">
                        <Label htmlFor="studentId">Student with Credit</Label>
                        <Select name="studentId_display" required value={selectedStudentId} onValueChange={setSelectedStudentId}>
                            <SelectTrigger id="studentId">
                                <SelectValue placeholder="Select a student..." />
                            </SelectTrigger>
                            <SelectContent>
                                {students.length > 0 ? (
                                    students.map(student => (
                                        <SelectItem key={student.id} value={student.id}>
                                            {student.name} ({student.studentNumber}) - Credit: {(studentCreditMap.get(student.id) || 0).toFixed(2)}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <div className="p-4 text-center text-sm text-muted-foreground">No students with a credit balance found.</div>
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="refundedById">Refunded By</Label>
                        <Select name="refundedById_display" required value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
                            <SelectTrigger id="refundedById">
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

                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes</Label>
                        <Textarea id="notes" name="notes" placeholder="Reason for refund..." />
                    </div>

                    <Separator />
                    
                    <div className="space-y-3 rounded-md border p-4">
                        <h4 className="font-medium">Refund Calculation</h4>
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Student Credit Balance:</span>
                            <span className="font-mono">{creditBalance.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                                Deduction
                                {deductionReason && <span className="text-xs"> ({deductionReason})</span>}
                            </span>
                            <span className="font-mono text-destructive">- {deductionAmount.toFixed(2)}</span>
                        </div>
                        <Separator />
                         <div className="flex justify-between font-semibold text-lg">
                            <span>Final Refund Amount:</span>
                            <span className="font-mono">{finalRefundAmount.toFixed(2)}</span>
                        </div>
                    </div>


                </CardContent>
                <CardFooter>
                    <SubmitButton disabled={!selectedStudentId || !selectedEmployeeId || creditBalance <= 0} />
                </CardFooter>
            </form>
        </Card>
    );
}

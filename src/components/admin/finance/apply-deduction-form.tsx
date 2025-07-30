

'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, AlertCircle, CheckCircle, MinusCircle, PlusCircle, Trash2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { applyDeduction, type DeductionApplicationState } from '@/app/admin/dashboard/finance/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { MasterDeduction } from '@/app/admin/dashboard/settings/deductions/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '../../ui/textarea';
import { Separator } from '@/components/ui/separator';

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
          Apply Deductions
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
    const [deductionToAddId, setDeductionToAddId] = useState('');
    const [selectedDeductions, setSelectedDeductions] = useState<MasterDeduction[]>([]);


    useEffect(() => {
        if (state.message && !state.error) {
            router.push('/admin/dashboard/finance');
        }
    }, [state.message, state.error, router]);

    const creditBalance = useMemo(() => {
        return studentCreditMap.get(selectedStudentId) || 0;
    }, [selectedStudentId, studentCreditMap]);
    
    const totalDeductionAmount = useMemo(() => {
        return selectedDeductions.reduce((sum, d) => sum + d.amount, 0);
    }, [selectedDeductions]);

    const canApplyDeductions = creditBalance > 0 && totalDeductionAmount > 0 && creditBalance >= totalDeductionAmount;
    
    const handleAddDeduction = () => {
        if (!deductionToAddId) return;
        const deduction = masterDeductions.find(d => d.id === deductionToAddId);
        if (deduction && !selectedDeductions.some(sd => sd.id === deduction.id)) {
            setSelectedDeductions(prev => [...prev, deduction]);
        }
        setDeductionToAddId('');
    };

    const handleRemoveDeduction = (deductionId: string) => {
        setSelectedDeductions(prev => prev.filter(d => d.id !== deductionId));
    };

    return (
        <Card>
            <form action={formAction} ref={formRef}>
                <CardHeader>
                    <CardTitle>Apply Student Deduction(s)</CardTitle>
                    <CardDescription>
                        Select a student with a credit balance and add one or more deduction types to apply to their account.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {state.error && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>}
                    
                    <input type="hidden" name="studentId" value={selectedStudentId} />
                    <input type="hidden" name="deductedById" value={selectedEmployeeId} />
                    {selectedDeductions.map(d => (
                        <input key={d.id} type="hidden" name="deductionIds" value={d.id} />
                    ))}
                    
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
                        <div className="flex items-start sm:items-center gap-2 flex-col sm:flex-row">
                            <Select value={deductionToAddId} onValueChange={setDeductionToAddId}>
                                <SelectTrigger id="deductionId_display"><SelectValue placeholder="Select a deduction type..." /></SelectTrigger>
                                <SelectContent>
                                    {masterDeductions.map(deduction => (
                                        <SelectItem key={deduction.id} value={deduction.id} disabled={selectedDeductions.some(sd => sd.id === deduction.id)}>
                                            {deduction.name} - R{deduction.amount.toFixed(2)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button type="button" onClick={handleAddDeduction} disabled={!deductionToAddId} className="w-full sm:w-auto">
                                <PlusCircle className="mr-2 h-4 w-4" /> Add Deduction
                            </Button>
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label>Deductions to Apply</Label>
                        {selectedDeductions.length > 0 ? (
                            <div className="border rounded-md divide-y divide-border">
                                {selectedDeductions.map(deduction => (
                                    <div key={deduction.id} className="flex items-center justify-between p-3">
                                        <p className="font-medium">{deduction.name}</p>
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono">R{deduction.amount.toFixed(2)}</span>
                                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleRemoveDeduction(deduction.id)}>
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                <div className="flex items-center justify-between p-3 font-semibold bg-muted">
                                    <p>Total Deduction</p>
                                    <span className="font-mono">R{totalDeductionAmount.toFixed(2)}</span>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-4 border rounded-md text-sm text-muted-foreground">
                                No deductions added yet.
                            </div>
                        )}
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

                    {totalDeductionAmount > 0 && !canApplyDeductions && (
                         <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Cannot Apply Deduction</AlertTitle>
                            <AlertDescription>The student's credit balance of R{creditBalance.toFixed(2)} is less than the total deduction amount of R{totalDeductionAmount.toFixed(2)}.</AlertDescription>
                        </Alert>
                    )}

                </CardContent>
                <CardFooter>
                    <SubmitButton disabled={!selectedStudentId || !selectedEmployeeId || selectedDeductions.length === 0 || !canApplyDeductions} />
                </CardFooter>
            </form>
        </Card>
    );
}

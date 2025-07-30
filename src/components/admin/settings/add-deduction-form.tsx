
'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, PlusCircle, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addDeduction, type DeductionActionState } from '@/app/admin/dashboard/settings/deductions/actions';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding...
        </>
      ) : (
        <>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Deduction Type
        </>
      )}
    </Button>
  );
}

const initialState: DeductionActionState = {
  message: null,
  error: null,
  errors: {},
};

type AddDeductionFormProps = {
    onSuccess: () => void;
};

export default function AddDeductionForm({ onSuccess }: AddDeductionFormProps) {
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction] = useActionState(addDeduction, initialState);

    useEffect(() => {
        if (state.message) {
            formRef.current?.reset();
            onSuccess();
        }
    }, [state.message, onSuccess]);

    return (
        <Card>
            <form ref={formRef} action={formAction}>
                <CardHeader>
                    <CardTitle>Add New Deduction</CardTitle>
                    <CardDescription>
                        Create a new reusable deduction type.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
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

                    <div className="space-y-2">
                        <Label htmlFor="name">Deduction Name</Label>
                        <Input id="name" name="name" placeholder="e.g., Lost Student Card" required />
                        {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
                    </div>

                    <div className="space-y-2">
                       <Label htmlFor="amount">Amount (R)</Label>
                       <Input id="amount" name="amount" type="number" placeholder="50.00" required step="0.01" />
                       {state.errors?.amount && <p className="text-sm font-medium text-destructive">{state.errors.amount[0]}</p>}
                   </div>
                </CardContent>
                <CardFooter>
                    <SubmitButton />
                </CardFooter>
            </form>
        </Card>
    );
}

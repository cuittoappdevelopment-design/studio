
'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, PlusCircle, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addRatingCriterion, type RatingCriterionActionState } from '@/app/admin/dashboard/settings/ratings/actions';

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
          Add Criterion
        </>
      )}
    </Button>
  );
}

const initialState: RatingCriterionActionState = {
  message: null,
  error: null,
  errors: {},
};

type AddRatingCriterionFormProps = {
    onSuccess: () => void;
};

export default function AddRatingCriterionForm({ onSuccess }: AddRatingCriterionFormProps) {
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction] = useActionState(addRatingCriterion, initialState);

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
                    <CardTitle>Add New Criterion</CardTitle>
                    <CardDescription>
                        Create a new criterion to rate students against.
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
                    
                    <div className="space-y-2">
                        <Label htmlFor="name">Criterion Name</Label>
                        <Input id="name" name="name" placeholder="e.g., Professionalism" required />
                        {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
                    </div>

                    <div className="space-y-2">
                       <Label htmlFor="description">Description (Optional)</Label>
                       <Textarea id="description" name="description" placeholder="A brief overview of what this criterion measures." />
                       {state.errors?.description && <p className="text-sm font-medium text-destructive">{state.errors.description[0]}</p>}
                   </div>
                </CardContent>
                <CardFooter>
                    <SubmitButton />
                </CardFooter>
            </form>
        </Card>
    );
}

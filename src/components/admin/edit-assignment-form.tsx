'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { updateAssignment, type AssignmentUpdateState } from '@/app/admin/dashboard/assignments/actions';
import type { MasterAssignment } from '@/app/admin/dashboard/assignments/actions';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save Changes
        </>
      )}
    </Button>
  );
}

const initialState: AssignmentUpdateState = {
  message: null,
  error: null,
  errors: {},
};

export default function EditAssignmentForm({ assignment }: { assignment: MasterAssignment }) {
  const [state, formAction] = useActionState(updateAssignment, initialState);
  
  return (
    <Card>
      <form action={formAction}>
        <CardHeader>
          <CardTitle>Edit Master Assignment</CardTitle>
          <CardDescription>
            Update the details for "{assignment.name}".
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <input type="hidden" name="id" value={assignment.id} />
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
                <Label htmlFor="name">Assignment Name</Label>
                <Input id="name" name="name" defaultValue={assignment.name} required />
                 {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
            </div>

            <div className="space-y-2">
                <Label htmlFor="description">Assignment Description</Label>
                <Textarea id="description" name="description" defaultValue={assignment.description} rows={4} />
                {state.errors?.description && <p className="text-sm font-medium text-destructive">{state.errors.description[0]}</p>}
            </div>

        </CardContent>
        <CardFooter>
            <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  )
}

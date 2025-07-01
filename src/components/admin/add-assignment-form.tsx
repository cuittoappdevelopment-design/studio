'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, PlusCircle, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addAssignmentToCourse, type ManageCourseActionState } from '@/app/admin/dashboard/courses/actions';
import type { MasterAssignment } from '@/app/admin/dashboard/assignments/actions';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding Assignment...
        </>
      ) : (
        <>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Assignment
        </>
      )}
    </Button>
  );
}

const initialState: ManageCourseActionState = {
  message: null,
  error: null,
  errors: {},
};

export default function AddAssignmentForm({ courseId, masterAssignments }: { courseId: string, masterAssignments: MasterAssignment[] }) {
    const formRef = useRef<HTMLFormElement>(null);
    const addAssignmentAction = addAssignmentToCourse.bind(null, courseId);
    const [state, formAction] = useActionState(addAssignmentAction, initialState);

    useEffect(() => {
        if(state?.message) {
            formRef.current?.reset();
        }
    }, [state]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Add New Assignment</CardTitle>
            </CardHeader>
            <CardContent>
                <form ref={formRef} action={formAction} className="space-y-4">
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
                        <Label htmlFor="assignmentId">Assignment Name</Label>
                        <Select name="assignmentId" required>
                            <SelectTrigger id="assignmentId">
                                <SelectValue placeholder="Select an assignment" />
                            </SelectTrigger>
                            <SelectContent>
                                {masterAssignments.map((asn) => (
                                    <SelectItem key={asn.id} value={asn.id}>
                                        {asn.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {state.errors?.assignmentId && <p className="text-sm font-medium text-destructive">{state.errors.assignmentId[0]}</p>}
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="assignment-weight">Weight (%)</Label>
                        <Input id="assignment-weight" name="weight" type="number" placeholder="e.g., 50" required min="0" max="100" />
                         <p className="text-sm text-muted-foreground">The contribution of this assignment to the final mark.</p>
                        {state.errors?.weight && <p className="text-sm font-medium text-destructive">{state.errors.weight[0]}</p>}
                    </div>
                    <SubmitButton />
                </form>
            </CardContent>
        </Card>
    );
}

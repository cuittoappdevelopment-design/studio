'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, PlusCircle, AlertCircle, ArrowLeft } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addAssignment, type AssignmentAddState } from '../actions';
import Link from 'next/link';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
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

const initialState: AssignmentAddState = {
  message: null,
  error: null,
  errors: {},
};

export default function AddAssignmentPage() {
    const router = useRouter();
    const [state, formAction] = useActionState(addAssignment, initialState);
    
    useEffect(() => {
        if (state.message) {
            router.push('/admin/dashboard/assignments');
        }
    }, [state.message, router]);

    return (
         <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/assignments">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Assignment Management
                        </Link>
                    </Button>
                </div>
                <Card>
                    <form action={formAction}>
                        <CardHeader>
                            <CardTitle>Add New Master Assignment</CardTitle>
                            <CardDescription>
                                Create a new assignment that can be used in any course.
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
                                <Label htmlFor="name">Assignment Name</Label>
                                <Input id="name" name="name" placeholder="e.g., Final Assessment" required />
                                {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Assignment Description (Optional)</Label>
                                <Textarea id="description" name="description" placeholder="A brief overview of the assignment." />
                                {state.errors?.description && <p className="text-sm font-medium text-destructive">{state.errors.description[0]}</p>}
                            </div>
                        </CardContent>
                        <CardFooter>
                            <SubmitButton />
                        </CardFooter>
                    </form>
                </Card>
            </div>
        </div>
    );
}

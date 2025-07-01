'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, PlusCircle, AlertCircle, ArrowLeft } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addModule, type ModuleAddState } from '../actions';
import Link from 'next/link';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding Module...
        </>
      ) : (
        <>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Module
        </>
      )}
    </Button>
  );
}

const initialState: ModuleAddState = {
  message: null,
  error: null,
  errors: {},
};

export default function AddModulePage() {
    const router = useRouter();
    const [state, formAction] = useActionState(addModule, initialState);
    
    useEffect(() => {
        if (state.message) {
            // Redirect back to the modules list on success
            router.push('/admin/dashboard/modules');
        }
    }, [state.message, router]);

    return (
         <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/modules">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Module Management
                        </Link>
                    </Button>
                </div>
                <Card>
                    <form action={formAction}>
                        <CardHeader>
                            <CardTitle>Add New Master Module</CardTitle>
                            <CardDescription>
                                Create a new module that can be used in any course.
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
                                <Label htmlFor="courseCode">Course Code</Label>
                                <Input id="courseCode" name="courseCode" placeholder="e.g., E, D, C" required />
                                {state.errors?.courseCode && <p className="text-sm font-medium text-destructive">{state.errors.courseCode[0]}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Module Description</Label>
                                <Textarea id="description" name="description" placeholder="A brief overview of the module." required />
                                {state.errors?.description && <p className="text-sm font-medium text-destructive">{state.errors.description[0]}</p>}
                            </div>
                             <div className="flex items-center space-x-3">
                                <Checkbox id="active" name="active" defaultChecked={true} />
                                <div className="grid gap-1.5 leading-none">
                                    <Label htmlFor="active" className="cursor-pointer">
                                        Active
                                    </Label>
                                    <p className="text-sm text-muted-foreground">
                                        Active modules can be added to courses.
                                    </p>
                                </div>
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

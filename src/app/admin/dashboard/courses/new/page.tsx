'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, PlusCircle, AlertCircle, ArrowLeft } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addCourse, type CourseActionState } from '../actions';
import Link from 'next/link';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding Course...
        </>
      ) : (
        <>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Course
        </>
      )}
    </Button>
  );
}

const initialState: CourseActionState = {
  message: null,
  error: null,
  errors: {},
};

export default function AddCoursePage() {
    const router = useRouter();
    const [state, formAction] = useActionState(addCourse, initialState);
    
    useEffect(() => {
        if (state.message) {
            // Redirect back to the courses list on success
            router.push('/admin/dashboard/courses');
        }
    }, [state.message, router]);

    return (
         <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/courses">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Course Management
                        </Link>
                    </Button>
                </div>
                <Card>
                    <form action={formAction}>
                        <CardHeader>
                            <CardTitle>Add New Course</CardTitle>
                            <CardDescription>
                                Create a new course like "Grade D" or "Advanced Web Development". You can add modules and assignments after creating the course.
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
                                <Label htmlFor="name">Course Name</Label>
                                <Input id="name" name="name" placeholder="e.g., Grade E" required />
                                {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="courseCode">Course Code (Optional)</Label>
                                <Input id="courseCode" name="courseCode" placeholder="e.g., E, D, C" />
                                <p className="text-sm text-muted-foreground">
                                    If provided, this code will be used to filter relevant master modules (e.g., a code of 'D' will only show Grade D modules).
                                </p>
                                {state.errors?.courseCode && <p className="text-sm font-medium text-destructive">{state.errors.courseCode[0]}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Course Description (Optional)</Label>
                                <Textarea id="description" name="description" placeholder="A brief overview of the course." />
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

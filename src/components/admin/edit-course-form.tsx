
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
import { updateCourse, type CourseActionState, type Course } from '@/app/admin/dashboard/courses/actions';
import Image from 'next/image';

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

const initialState: CourseActionState = {
  message: null,
  error: null,
  errors: {},
};

export default function EditCourseForm({ course }: { course: Course }) {
  const updateCourseWithId = updateCourse.bind(null, course.id);
  const [state, formAction] = useActionState(updateCourseWithId, initialState);
  
  return (
    <Card>
      <form action={formAction}>
        <CardHeader>
          <CardTitle>Edit Course</CardTitle>
          <CardDescription>
            Update the details for "{course.name}".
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
                <Label htmlFor="name">Course Name</Label>
                <Input id="name" name="name" defaultValue={course.name} required />
                 {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
            </div>

            <div className="space-y-2">
                <Label htmlFor="description">Course Description</Label>
                <Textarea id="description" name="description" defaultValue={course.description} rows={4} />
                {state.errors?.description && <p className="text-sm font-medium text-destructive">{state.errors.description[0]}</p>}
            </div>
            
            <div className="space-y-2">
                <Label htmlFor="psiraPrice">PSIRA Price (Optional)</Label>
                <Input id="psiraPrice" name="psiraPrice" type="number" defaultValue={course.psiraPrice} placeholder="0.00" step="0.01" />
                <p className="text-sm text-muted-foreground">
                    The separate registration fee for PSIRA for this course.
                </p>
                {state.errors?.psiraPrice && <p className="text-sm font-medium text-destructive">{state.errors.psiraPrice[0]}</p>}
            </div>

            <div className="space-y-2">
                <Label htmlFor="image">Course Image</Label>
                <Input id="image" name="image" type="file" accept="image/*" />
                <p className="text-sm text-muted-foreground">Upload a new image to replace the current one. Leave blank to keep the existing image.</p>
                {course.imageUrl && (
                    <div className="mt-2">
                        <p className="text-sm font-medium text-muted-foreground mb-2">Current Image:</p>
                        <Image src={course.imageUrl} alt={course.name} width={128} height={128} className="rounded-md object-cover h-32 w-32 border" />
                    </div>
                )}
            </div>

        </CardContent>
        <CardFooter>
            <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  )
}

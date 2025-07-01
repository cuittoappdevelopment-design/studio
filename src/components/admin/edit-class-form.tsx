'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { updateClass, type ClassActionState, type ClassData } from '@/app/admin/dashboard/classes/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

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

const initialState: ClassActionState = {
  message: null,
  error: null,
  errors: {},
};

export default function EditClassForm({ classData, instructors }: { classData: ClassData, instructors: UserData[] }) {
  const updateClassAction = updateClass.bind(null, classData.id);
  const [state, formAction] = useActionState(updateClassAction, initialState);
  
  return (
    <Card>
      <form action={formAction}>
        <CardHeader>
          <CardTitle>Edit Class Details</CardTitle>
          <CardDescription>
            Update the instructor, classroom, and capacity for this class.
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
                <Label htmlFor="classroomNumber">Classroom Number</Label>
                <Input id="classroomNumber" name="classroomNumber" defaultValue={classData.classroomNumber} required />
                {state.errors?.classroomNumber && <p className="text-sm font-medium text-destructive">{state.errors.classroomNumber[0]}</p>}
            </div>

            <div className="space-y-2">
                <Label htmlFor="classCapacity">Class Capacity</Label>
                <Input id="classCapacity" name="classCapacity" type="number" defaultValue={classData.classCapacity} required min="1" />
                {state.errors?.classCapacity && <p className="text-sm font-medium text-destructive">{state.errors.classCapacity[0]}</p>}
            </div>

             <div className="space-y-2">
                <Label htmlFor="instructorId">Instructor</Label>
                 <Select name="instructorId" required defaultValue={classData.instructorId}>
                    <SelectTrigger id="instructorId">
                        <SelectValue placeholder="Select an instructor" />
                    </SelectTrigger>
                    <SelectContent>
                        {instructors.map((instructor) => (
                            <SelectItem key={instructor.id} value={instructor.id}>
                                {instructor.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {state.errors?.instructorId && <p className="text-sm font-medium text-destructive">{state.errors.instructorId[0]}</p>}
            </div>
            
        </CardContent>
        <CardFooter>
            <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  )
}

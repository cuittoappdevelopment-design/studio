
'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { UserData } from '@/app/admin/dashboard/actions';
import { updateStudent, type StudentUpdateState } from '@/app/admin/dashboard/students/[id]/edit/actions';
import { Textarea } from '../ui/textarea';
import { format, parseISO } from 'date-fns';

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

const initialState: StudentUpdateState = {
  message: null,
  error: null,
  errors: {},
};

type EditStudentFormProps = {
    student: UserData;
};

export default function EditStudentForm({ student }: EditStudentFormProps) {
  const [state, formAction] = useActionState(updateStudent, initialState);
  
  return (
    <Card>
      <form action={formAction}>
        <CardHeader>
          <CardTitle>Edit Student</CardTitle>
          <CardDescription>
            Update the details for {student.name}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <input type="hidden" name="id" value={student.id} />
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                  <Label htmlFor="firstName">First Name(s)</Label>
                  <Input id="firstName" name="firstName" defaultValue={student.firstName ?? ''} required />
                  {state.errors?.firstName && <p className="text-sm font-medium text-destructive">{state.errors.firstName[0]}</p>}
              </div>
              <div className="space-y-2">
                  <Label htmlFor="surname">Surname</Label>
                  <Input id="surname" name="surname" defaultValue={student.surname ?? ''} required />
                  {state.errors?.surname && <p className="text-sm font-medium text-destructive">{state.errors.surname[0]}</p>}
              </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" name="email" type="email" defaultValue={student.email} required />
                 {state.errors?.email && <p className="text-sm font-medium text-destructive">{state.errors.email[0]}</p>}
            </div>
             <div className="space-y-2">
                <Label htmlFor="identityNumber">Identity Number</Label>
                <Input id="identityNumber" name="identityNumber" defaultValue={student.identityNumber ?? ''} required />
                {state.errors?.identityNumber && <p className="text-sm font-medium text-destructive">{state.errors.identityNumber[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Full Address</Label>
              <Textarea id="address" name="address" defaultValue={student.address ?? ''} required />
              {state.errors?.address && <p className="text-sm font-medium text-destructive">{state.errors.address[0]}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="cellNumber">Cell Number</Label>
                <Input id="cellNumber" name="cellNumber" type="tel" defaultValue={student.cellNumber ?? ''} required />
                {state.errors?.cellNumber && <p className="text-sm font-medium text-destructive">{state.errors.cellNumber[0]}</p>}
            </div>
             <div className="space-y-2">
                <Label htmlFor="psiraNumber">PSIRA Number (Optional)</Label>
                <Input id="psiraNumber" name="psiraNumber" defaultValue={student.psiraNumber ?? ''} />
                {state.errors?.psiraNumber && <p className="text-sm font-medium text-destructive">{state.errors.psiraNumber[0]}</p>}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="studentNumber">Student Number</Label>
                    <Input id="studentNumber" name="studentNumber" defaultValue={student.studentNumber ?? ''} disabled />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="createdAt">Date Created</Label>
                    <Input 
                        id="createdAt" 
                        name="createdAt" 
                        defaultValue={student.createdAt ? format(parseISO(student.createdAt), 'PPP') : 'N/A'} 
                        disabled 
                    />
                </div>
            </div>
        </CardContent>
        <CardFooter>
            <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  )
}

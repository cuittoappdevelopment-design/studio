'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, UserPlus, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addUser, type UserState } from '@/app/admin/dashboard/actions';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding Student...
        </>
      ) : (
        <>
          <UserPlus className="mr-2 h-4 w-4" />
          Add Student
        </>
      )}
    </Button>
  );
}

const initialState: UserState = {
  message: null,
  error: null,
};

function UserForm({ onCancel }: { onCancel: () => void }) {
  const [state, formAction] = useActionState(addUser, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.message) {
      formRef.current?.reset();
    }
  }, [state.message]);


  return (
     <form ref={formRef} action={formAction} className="space-y-6">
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
        <input type="hidden" name="role" value="student" />
        <div className="space-y-2">
            <Label htmlFor="student-name">Full Name</Label>
            <Input id="student-name" name="name" placeholder="John Doe" required />
        </div>
        <div className="space-y-2">
            <Label htmlFor="student-email">Email Address</Label>
            <Input id="student-email" name="email" type="email" placeholder="student@example.com" required />
        </div>
         <div className="space-y-2">
            <Label htmlFor="student-identity-number">Identity Number</Label>
            <Input id="student-identity-number" name="identityNumber" placeholder="e.g., National ID" required />
        </div>
        <div className="space-y-2">
            <Label htmlFor="student-password">Password</Label>
            <Input id="student-password" name="password" type="password" placeholder="Required for new users" />
        </div>
        <div className="flex items-center gap-4">
            <SubmitButton />
            <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>
        </div>
     </form>
  )
}

export default function StudentManagement() {
  const [isFormVisible, setIsFormVisible] = useState(false);

  if (!isFormVisible) {
    return (
      <Button onClick={() => setIsFormVisible(true)}>
        <UserPlus className="mr-2 h-4 w-4" />
        Add New Student
      </Button>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add New Student</CardTitle>
        <CardDescription>Fill out the form to add a new student. If a user with the same email already exists, they will be assigned the student role. Otherwise, a new user will be created.</CardDescription>
      </CardHeader>
      <CardContent>
        <UserForm onCancel={() => setIsFormVisible(false)} />
      </CardContent>
    </Card>
  );
}

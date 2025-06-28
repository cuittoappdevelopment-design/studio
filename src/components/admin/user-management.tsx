'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, UserPlus, AlertCircle, CheckCircle } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addUser, type UserState } from '@/app/admin/dashboard/actions';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding User...
        </>
      ) : (
        <>
          <UserPlus className="mr-2 h-4 w-4" />
          Add User
        </>
      )}
    </Button>
  );
}

const initialState: UserState = {
  message: null,
  error: null,
};

function UserForm({ role }: { role: 'student' | 'employee' }) {
  const [state, formAction] = useActionState(addUser, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.message) {
      formRef.current?.reset();
    }
  }, [state.message]);


  return (
     <form action={formAction} ref={formRef} className="space-y-6">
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
        <input type="hidden" name="role" value={role} />
        <div className="space-y-2">
            <Label htmlFor={`${role}-name`}>Full Name</Label>
            <Input id={`${role}-name`} name="name" placeholder="John Doe" required />
        </div>
        <div className="space-y-2">
            <Label htmlFor={`${role}-email`}>Email Address</Label>
            <Input id={`${role}-email`} name="email" type="email" placeholder={`${role}@example.com`} required />
        </div>
        <div className="space-y-2">
            <Label htmlFor={`${role}-password`}>Password</Label>
            <Input id={`${role}-password`} name="password" type="password" placeholder="••••••••" required />
        </div>
        <SubmitButton />
     </form>
  )
}

export default function UserManagement() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>User Management</CardTitle>
        <CardDescription>Add new students or employees to the system.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="student">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="student">Add Student</TabsTrigger>
            <TabsTrigger value="employee">Add Employee</TabsTrigger>
          </TabsList>
          <TabsContent value="student" className="pt-6">
            <UserForm role="student" />
          </TabsContent>
          <TabsContent value="employee" className="pt-6">
            <UserForm role="employee" />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}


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
import { Checkbox } from '../ui/checkbox';
import { Textarea } from '../ui/textarea';
import { Separator } from '../ui/separator';
import { PasswordInput } from '../ui/password-input';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding Employee...
        </>
      ) : (
        <>
          <UserPlus className="mr-2 h-4 w-4" />
          Add Employee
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
    // When a success message is received, reset the form fields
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
        <input type="hidden" name="role" value="employee" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <Label htmlFor="employee-firstName">First Name(s)</Label>
                <Input id="employee-firstName" name="firstName" placeholder="Jane" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="employee-surname">Surname</Label>
                <Input id="employee-surname" name="surname" placeholder="Doe" required />
            </div>
        </div>
        <div className="space-y-2">
            <Label htmlFor="employee-email">Email Address</Label>
            <Input id="employee-email" name="email" type="email" placeholder="employee@example.com" required />
        </div>
        <div className="space-y-2">
            <Label htmlFor="employee-identity-number">Identity Number</Label>
            <Input id="employee-identity-number" name="identityNumber" placeholder="e.g., National ID" required />
        </div>
        <div className="space-y-2">
            <Label htmlFor="employee-address">Full Address (Optional)</Label>
            <Textarea id="employee-address" name="address" placeholder="123 Main St, Anytown, 12345" />
        </div>
        <div className="space-y-2">
            <Label htmlFor="employee-cellNumber">Cell Number (Optional)</Label>
            <Input id="employee-cellNumber" name="cellNumber" type="tel" placeholder="e.g. 0821234567" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <Label htmlFor="employee-payroll-number">Payroll Number (Optional)</Label>
                <Input id="employee-payroll-number" name="payrollNumber" placeholder="e.g., 98765" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="employee-psira-number">PSIRA Number (Optional)</Label>
                <Input id="employee-psira-number" name="psiraNumber" placeholder="e.g., 1234567" />
            </div>
        </div>
        <Separator />
        <div className="space-y-4">
            <Label>Job Titles</Label>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-4">
                 <div className="flex items-center space-x-3">
                    <Checkbox id="employee-is-instructor" name="isInstructor" />
                    <Label htmlFor="employee-is-instructor" className="cursor-pointer font-normal">Instructor</Label>
                </div>
                 <div className="flex items-center space-x-3">
                    <Checkbox id="employee-is-manager" name="isManager" />
                    <Label htmlFor="employee-is-manager" className="cursor-pointer font-normal">Manager</Label>
                </div>
                 <div className="flex items-center space-x-3">
                    <Checkbox id="employee-is-trainingManager" name="isTrainingManager" />
                    <Label htmlFor="employee-is-trainingManager" className="cursor-pointer font-normal">Training Manager</Label>
                </div>
                 <div className="flex items-center space-x-3">
                    <Checkbox id="employee-is-clerk" name="isClerk" />
                    <Label htmlFor="employee-is-clerk" className="cursor-pointer font-normal">Clerk</Label>
                </div>
            </div>
        </div>
        
        <div className="space-y-2">
            <Label htmlFor="employee-password">Password</Label>
            <PasswordInput id="employee-password" name="password" placeholder="Required for new users" />
        </div>
        <div className="flex items-center gap-4">
          <SubmitButton />
          <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>
        </div>
     </form>
  )
}

export default function EmployeeManagement() {
    const [isFormVisible, setIsFormVisible] = useState(false);

    if (!isFormVisible) {
        return (
        <Button onClick={() => setIsFormVisible(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Add New Employee
        </Button>
        );
    }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add New Employee</CardTitle>
        <CardDescription>Fill out the form to add a new employee. If a user with the same email already exists, they will be assigned the employee role. Otherwise, a new user will be created.</CardDescription>
      </CardHeader>
      <CardContent>
        <UserForm onCancel={() => setIsFormVisible(false)} />
      </CardContent>
    </Card>
  );
}

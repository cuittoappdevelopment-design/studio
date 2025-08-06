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
import { updateEmployee, type EmployeeUpdateState } from '@/app/admin/dashboard/employees/[id]/edit/actions';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '../ui/textarea';
import { Separator } from '../ui/separator';
import { PasswordInput } from '../ui/password-input';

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

const initialState: EmployeeUpdateState = {
  message: null,
  error: null,
  errors: {},
};

type EditEmployeeFormProps = {
    employee: UserData;
};

export default function EditEmployeeForm({ employee }: EditEmployeeFormProps) {
  const [state, formAction] = useActionState(updateEmployee, initialState);
  
  return (
    <Card>
      <form action={formAction}>
        <CardHeader>
          <CardTitle>Edit Employee</CardTitle>
          <CardDescription>
            Update the details for {employee.name}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <input type="hidden" name="id" value={employee.id} />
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
                    <Input id="firstName" name="firstName" defaultValue={employee.firstName ?? ''} required />
                    {state.errors?.firstName && <p className="text-sm font-medium text-destructive">{state.errors.firstName[0]}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="surname">Surname</Label>
                    <Input id="surname" name="surname" defaultValue={employee.surname ?? ''} required />
                    {state.errors?.surname && <p className="text-sm font-medium text-destructive">{state.errors.surname[0]}</p>}
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" name="email" type="email" defaultValue={employee.email} required />
                 {state.errors?.email && <p className="text-sm font-medium text-destructive">{state.errors.email[0]}</p>}
            </div>
             <div className="space-y-2">
                <Label htmlFor="identityNumber">Identity Number</Label>
                <Input id="identityNumber" name="identityNumber" defaultValue={employee.identityNumber ?? ''} />
                {state.errors?.identityNumber && <p className="text-sm font-medium text-destructive">{state.errors.identityNumber[0]}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="address">Full Address (Optional)</Label>
                <Textarea id="address" name="address" defaultValue={employee.address ?? ''} />
                {state.errors?.address && <p className="text-sm font-medium text-destructive">{state.errors.address[0]}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="cellNumber">Cell Number (Optional)</Label>
                <Input id="cellNumber" name="cellNumber" type="tel" defaultValue={employee.cellNumber ?? ''} />
                {state.errors?.cellNumber && <p className="text-sm font-medium text-destructive">{state.errors.cellNumber[0]}</p>}
            </div>
             <div className="space-y-2">
                <Label htmlFor="payrollNumber">Payroll Number (Optional)</Label>
                <Input id="payrollNumber" name="payrollNumber" defaultValue={employee.payrollNumber ?? ''} />
                {state.errors?.payrollNumber && <p className="text-sm font-medium text-destructive">{state.errors.payrollNumber[0]}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="psiraNumber">PSIRA Number (Optional)</Label>
                <Input id="psiraNumber" name="psiraNumber" defaultValue={employee.psiraNumber ?? ''} />
                {state.errors?.psiraNumber && <p className="text-sm font-medium text-destructive">{state.errors.psiraNumber[0]}</p>}
            </div>
            <Separator />
            <div className="space-y-4">
                <Label>Job Titles</Label>
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-4">
                    <div className="flex items-center space-x-3">
                        <Checkbox id="isInstructor" name="isInstructor" defaultChecked={employee.isInstructor} />
                        <Label htmlFor="isInstructor" className="cursor-pointer font-normal">Instructor</Label>
                    </div>
                    <div className="flex items-center space-x-3">
                        <Checkbox id="isManager" name="isManager" defaultChecked={employee.isManager} />
                        <Label htmlFor="isManager" className="cursor-pointer font-normal">Manager</Label>
                    </div>
                    <div className="flex items-center space-x-3">
                        <Checkbox id="isTrainingManager" name="isTrainingManager" defaultChecked={employee.isTrainingManager} />
                        <Label htmlFor="isTrainingManager" className="cursor-pointer font-normal">Training Manager</Label>
                    </div>
                    <div className="flex items-center space-x-3">
                        <Checkbox id="isClerk" name="isClerk" defaultChecked={employee.isClerk} />
                        <Label htmlFor="isClerk" className="cursor-pointer font-normal">Clerk</Label>
                    </div>
                </div>
            </div>

            <Separator />
             <div className="space-y-4">
                <Label>Administrative Roles</Label>
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-4">
                    <div className="flex items-center space-x-3">
                        <Checkbox id="isAdmin" name="isAdmin" defaultChecked={employee.roles.includes('admin')} />
                        <Label htmlFor="isAdmin" className="cursor-pointer font-normal">Admin (Full Access)</Label>
                    </div>
                    <div className="flex items-center space-x-3">
                        <Checkbox id="isSupervisor" name="isSupervisor" defaultChecked={employee.roles.includes('supervisor')} />
                        <Label htmlFor="isSupervisor" className="cursor-pointer font-normal">Supervisor</Label>
                    </div>
                    <div className="flex items-center space-x-3">
                        <Checkbox id="isAdminClerk" name="isAdminClerk" defaultChecked={employee.roles.includes('admin_clerk')} />
                        <Label htmlFor="isAdminClerk" className="cursor-pointer font-normal">Admin Clerk</Label>
                    </div>
                </div>
            </div>

            <Separator />
            <div className="space-y-2">
                <Label htmlFor="employeeNumber">Employee Number</Label>
                <Input id="employeeNumber" name="employeeNumber" defaultValue={employee.employeeNumber ?? ''} disabled />
            </div>
        </CardContent>
        <CardFooter>
            <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  )
}

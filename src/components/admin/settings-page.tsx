

'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, AlertCircle, CheckCircle, Trash2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { clearSelectedData, type DataClearState } from '@/app/admin/dashboard/actions';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';

const dataCategories = [
    { id: 'students_employees', label: 'Student & Employee Data', description: 'Deletes all users who are only students or employees. For admins, it only removes their student/employee roles.' },
    { id: 'general_users', label: 'General User Accounts', description: 'Deletes all users who signed up but are not students, employees, or admins.' },
    { id: 'courses', label: 'Course Management Data', description: 'Deletes all courses, master modules, master assignments, and course pricing.' },
    { id: 'classes', label: 'Class & Result Data', description: 'Deletes all class schedules, student enrollments, and captured results.' },
    { id: 'finance', label: 'Financial Data', description: 'Deletes all payment history and allocation records.' },
    { id: 'company', label: 'Company Details', description: 'Deletes all public-facing company details (name, logo, address, etc.).' },
];

function ClearDataSubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();

  return (
    <AlertDialogAction asChild>
        <Button
            type="submit"
            variant="destructive"
            disabled={pending || disabled}
            className="w-full sm:w-auto"
        >
        {pending ? (
            <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Clearing Data...
            </>
        ) : (
            <>
                <Trash2 className="mr-2 h-4 w-4" />
                Yes, clear selected data
            </>
        )}
        </Button>
    </AlertDialogAction>
  );
}

const initialState: DataClearState = {
  message: null,
  error: null,
};

type SettingsPageProps = {
    isAdmin: boolean;
};

export default function SettingsPage({ isAdmin }: SettingsPageProps) {
  const [state, formAction] = useActionState(clearSelectedData, initialState);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());

  const handleCheckboxChange = (categoryId: string, checked: boolean) => {
    setSelectedCategories(prev => {
        const newSet = new Set(prev);
        if (checked) {
            newSet.add(categoryId);
        } else {
            newSet.delete(categoryId);
        }
        return newSet;
    });
  };

  const isDevelopment = process.env.NODE_ENV === 'development';

  if (!isAdmin) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>
                    You do not have the required permissions to view this page. This feature is for administrators only.
                </CardDescription>
            </CardHeader>
             <CardContent>
                <p className="text-sm text-muted-foreground">If you believe you should have access, please contact your system administrator.</p>
            </CardContent>
        </Card>
    );
  }

  if (!isDevelopment) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Settings Disabled</CardTitle>
                <CardDescription>
                    For safety, destructive actions like clearing data are disabled in the production environment.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground">This feature is only available when running the application in development mode.</p>
            </CardContent>
        </Card>
    );
  }

  return (
    <Card className="border-destructive">
      <form action={formAction}>
        <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>
            Select the data categories you wish to permanently delete. This action is irreversible.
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

            <div className="space-y-4 rounded-lg border p-4">
                 {dataCategories.map(category => (
                    <div key={category.id} className="flex items-start space-x-3">
                        <Checkbox 
                            id={category.id} 
                            name="categories"
                            value={category.id}
                            onCheckedChange={(checked) => handleCheckboxChange(category.id, !!checked)}
                        />
                        <div className="grid gap-1.5 leading-none">
                            <Label htmlFor={category.id} className="cursor-pointer font-semibold">
                                {category.label}
                            </Label>
                            <p className="text-sm text-muted-foreground">
                                {category.description}
                            </p>
                        </div>
                    </div>
                 ))}
            </div>

            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="w-full sm:w-auto" disabled={selectedCategories.size === 0}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Clear Selected Data ({selectedCategories.size})
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                You are about to permanently delete the selected data categories. This action cannot be undone. Please confirm you wish to proceed.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <ClearDataSubmitButton disabled={selectedCategories.size === 0} />
                        </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </CardContent>
      </form>
    </Card>
  );
}

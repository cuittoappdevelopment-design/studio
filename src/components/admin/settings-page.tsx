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
import { clearStudentAndEmployeeData, type DataClearState } from '@/app/admin/dashboard/actions';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <AlertDialogAction asChild>
        <Button
            type="submit"
            variant="destructive"
            disabled={pending}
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
            Yes, clear data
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
  const [state, formAction] = useActionState(clearStudentAndEmployeeData, initialState);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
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
      <CardHeader>
        <CardTitle className="text-destructive">Danger Zone</CardTitle>
        <CardDescription>
          These actions are destructive and cannot be undone. Please proceed with caution.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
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

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border border-border p-4">
            <div>
                <h3 className="font-semibold">Clear Student & Employee Data</h3>
                <p className="text-sm text-muted-foreground">
                    This will delete all users who are only students or employees. For users who are also admins, it will only remove their student/employee roles and numbers.
                </p>
            </div>
            
            <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="mt-2 sm:mt-0 sm:ml-4 flex-shrink-0">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Clear Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <form action={(formData) => {
                    formAction(formData);
                    setIsDialogOpen(false);
                }}>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete student and employee data from the database.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <SubmitButton />
                    </AlertDialogFooter>
                </form>
              </AlertDialogContent>
            </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

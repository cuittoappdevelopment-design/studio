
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
import { clearStudentAndEmployeeData, clearFinanceData, clearClassData, clearCourseManagementData, clearCompanyData, clearGeneralUsers, type DataClearState } from '@/app/admin/dashboard/actions';

function ClearStudentDataSubmitButton() {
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
            Yes, clear user data
            </>
        )}
        </Button>
    </AlertDialogAction>
  );
}

function ClearGeneralUsersSubmitButton() {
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
            Yes, clear general users
            </>
        )}
        </Button>
    </AlertDialogAction>
  );
}


function ClearFinanceDataSubmitButton() {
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
            Yes, clear financial data
            </>
        )}
        </Button>
    </AlertDialogAction>
  );
}

function ClearClassDataSubmitButton() {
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
            Yes, clear class data
            </>
        )}
        </Button>
    </AlertDialogAction>
  );
}

function ClearCourseDataSubmitButton() {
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
            Yes, clear course data
            </>
        )}
        </Button>
    </AlertDialogAction>
  );
}

function ClearCompanyDataSubmitButton() {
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
            Yes, clear company data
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
  const [studentDataState, studentDataFormAction] = useActionState(clearStudentAndEmployeeData, initialState);
  const [isStudentDialogOpen, setIsStudentDialogOpen] = useState(false);
  
  const [generalUsersState, generalUsersFormAction] = useActionState(clearGeneralUsers, initialState);
  const [isGeneralUsersDialogOpen, setIsGeneralUsersDialogOpen] = useState(false);

  const [financeDataState, financeDataFormAction] = useActionState(clearFinanceData, initialState);
  const [isFinanceDialogOpen, setIsFinanceDialogOpen] = useState(false);

  const [classDataState, classDataFormAction] = useActionState(clearClassData, initialState);
  const [isClassDataDialogOpen, setIsClassDataDialogOpen] = useState(false);

  const [courseDataState, courseDataFormAction] = useActionState(clearCourseManagementData, initialState);
  const [isCourseDataDialogOpen, setIsCourseDataDialogOpen] = useState(false);
  
  const [companyDataState, companyDataFormAction] = useActionState(clearCompanyData, initialState);
  const [isCompanyDataDialogOpen, setIsCompanyDataDialogOpen] = useState(false);
  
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
        {studentDataState?.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{studentDataState.error}</AlertDescription>
            </Alert>
          )}
        {studentDataState?.message && (
            <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{studentDataState.message}</AlertDescription>
            </Alert>
        )}
        {generalUsersState?.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{generalUsersState.error}</AlertDescription>
            </Alert>
          )}
        {generalUsersState?.message && (
            <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{generalUsersState.message}</AlertDescription>
            </Alert>
        )}
        {financeDataState?.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{financeDataState.error}</AlertDescription>
            </Alert>
          )}
        {financeDataState?.message && (
            <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{financeDataState.message}</AlertDescription>
            </Alert>
        )}
        {classDataState?.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{classDataState.error}</AlertDescription>
            </Alert>
          )}
        {classDataState?.message && (
            <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{classDataState.message}</AlertDescription>
            </Alert>
        )}
        {courseDataState?.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{courseDataState.error}</AlertDescription>
            </Alert>
          )}
        {courseDataState?.message && (
            <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{courseDataState.message}</AlertDescription>
            </Alert>
        )}
         {companyDataState?.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{companyDataState.error}</AlertDescription>
            </Alert>
          )}
        {companyDataState?.message && (
            <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{companyDataState.message}</AlertDescription>
            </Alert>
        )}

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border border-border p-4">
            <div>
                <h3 className="font-semibold">Clear Student & Employee Data</h3>
                <p className="text-sm text-muted-foreground">
                    This will delete all users who are only students or employees. For users who are also admins, it will only remove their student/employee roles and numbers.
                </p>
            </div>
            
            <AlertDialog open={isStudentDialogOpen} onOpenChange={setIsStudentDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="mt-2 sm:mt-0 sm:ml-4 flex-shrink-0">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Clear User Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <form action={(formData) => {
                    studentDataFormAction(formData);
                }}>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete student and employee data from the database.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <ClearStudentDataSubmitButton />
                    </AlertDialogFooter>
                </form>
              </AlertDialogContent>
            </AlertDialog>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border border-border p-4">
            <div>
                <h3 className="font-semibold">Clear General Users</h3>
                <p className="text-sm text-muted-foreground">
                    This will permanently delete all users who signed up but are not students or employees. Admin users will be preserved.
                </p>
            </div>
            
            <AlertDialog open={isGeneralUsersDialogOpen} onOpenChange={setIsGeneralUsersDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="mt-2 sm:mt-0 sm:ml-4 flex-shrink-0">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Clear General Users
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <form action={(formData) => {
                    generalUsersFormAction(formData);
                }}>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action is irreversible. This will permanently delete all general user accounts from the database.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <ClearGeneralUsersSubmitButton />
                    </AlertDialogFooter>
                </form>
              </AlertDialogContent>
            </AlertDialog>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border border-border p-4">
            <div>
                <h3 className="font-semibold">Clear Course Data</h3>
                <p className="text-sm text-muted-foreground">
                    This will permanently delete all courses, master modules, master assignments, and course pricing data.
                </p>
            </div>
            
            <AlertDialog open={isCourseDataDialogOpen} onOpenChange={setIsCourseDataDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="mt-2 sm:mt-0 sm:ml-4 flex-shrink-0">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Clear Course Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <form action={(formData) => {
                    courseDataFormAction(formData);
                }}>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action is irreversible. This will permanently delete all course management data from the database.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <ClearCourseDataSubmitButton />
                    </AlertDialogFooter>
                </form>
              </AlertDialogContent>
            </AlertDialog>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border border-border p-4">
            <div>
                <h3 className="font-semibold">Clear Financial Data</h3>
                <p className="text-sm text-muted-foreground">
                    This will permanently delete all payment history and allocation records from the database.
                </p>
            </div>
            
            <AlertDialog open={isFinanceDialogOpen} onOpenChange={setIsFinanceDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="mt-2 sm:mt-0 sm:ml-4 flex-shrink-0">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Clear Financial Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <form action={(formData) => {
                    financeDataFormAction(formData);
                }}>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action is irreversible. This will permanently delete all payment and allocation data from the database.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <ClearFinanceDataSubmitButton />
                    </AlertDialogFooter>
                </form>
              </AlertDialogContent>
            </AlertDialog>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border border-border p-4">
            <div>
                <h3 className="font-semibold">Clear Class Data</h3>
                <p className="text-sm text-muted-foreground">
                    This will permanently delete all class schedules, student enrollments, and captured results.
                </p>
            </div>
            
            <AlertDialog open={isClassDataDialogOpen} onOpenChange={setIsClassDataDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="mt-2 sm:mt-0 sm:ml-4 flex-shrink-0">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Clear Class Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <form action={(formData) => {
                    classDataFormAction(formData);
                }}>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action is irreversible. This will permanently delete all class and result data from the database.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <ClearClassDataSubmitButton />
                    </AlertDialogFooter>
                </form>
              </AlertDialogContent>
            </AlertDialog>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border border-border p-4">
            <div>
                <h3 className="font-semibold">Clear Company Data</h3>
                <p className="text-sm text-muted-foreground">
                    This will permanently delete all public-facing company details (name, logo, address, etc.).
                </p>
            </div>
            
            <AlertDialog open={isCompanyDataDialogOpen} onOpenChange={setIsCompanyDataDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="mt-2 sm:mt-0 sm:ml-4 flex-shrink-0">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Clear Company Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <form action={(formData) => {
                    companyDataFormAction(formData);
                }}>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action is irreversible. This will permanently delete all company branding and contact information.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <ClearCompanyDataSubmitButton />
                    </AlertDialogFooter>
                </form>
              </AlertDialogContent>
            </AlertDialog>
        </div>

      </CardContent>
    </Card>
  );
}

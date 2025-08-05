

'use client';

import { useState, useEffect, useActionState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Users, Undo2, MinusCircle, History, AlertTriangle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    clearStudents,
    clearEmployees,
    clearGeneralUsers,
    type ActionState
} from '@/app/admin/dashboard/settings/actions';
import { useToast } from '@/hooks/use-toast';

function AccessDeniedCard() {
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

const initialActionState: ActionState = { message: undefined, error: undefined };

function ActionCard({ title, description, buttonText, action, onActionSuccess }: {
  title: string;
  description: string;
  buttonText: string;
  action: () => Promise<ActionState>;
  onActionSuccess: (message: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction] = useActionState(action, initialActionState);
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();

  useEffect(() => {
    if (state.message) {
        toast({ title: 'Success', description: state.message });
        onActionSuccess(state.message);
        setIsOpen(false);
    }
    if (state.error) {
        toast({ variant: 'destructive', title: 'Error', description: state.error });
        setIsOpen(false);
    }
  }, [state, toast, onActionSuccess]);

  return (
    <div className="flex items-center justify-between p-4 border rounded-lg">
      <div>
        <h4 className="font-semibold">{title}</h4>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
        <Button variant="destructive" onClick={() => setIsOpen(true)}>
          {buttonText}
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently alter or delete data. Please confirm you wish to proceed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <form action={() => startTransition(() => formAction())}>
              <AlertDialogAction type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Yes, proceed
              </AlertDialogAction>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}


export default function AdminSettingsPage() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const userRole = localStorage.getItem('loggedInUserRole');
    setRole(userRole);
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <Skeleton className="h-9 w-1/2" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  const isAdmin = role === 'admin';

  if (!isAdmin) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                 <AccessDeniedCard />
            </div>
        </div>
    );
  }
  
  const handleActionSuccess = (message: string) => {
    // This could trigger a re-fetch of data if needed, but for now a toast is enough.
    console.log('Action successful:', message);
  };

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Admin Settings</h1>
          <p className="text-muted-foreground mt-1">
            Manage application-wide settings and data.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
                <Link href="/admin/dashboard/settings/roles">
                    <Users className="mr-2 h-4 w-4" />
                    View Roles & Responsibilities
                </Link>
            </Button>
             <Button asChild variant="outline">
                <Link href="/admin/dashboard/settings/refund-deductions">
                    <Undo2 className="mr-2 h-4 w-4" />
                    Refund Deductions
                </Link>
            </Button>
            <Button asChild variant="outline">
                <Link href="/admin/dashboard/settings/deductions">
                    <MinusCircle className="mr-2 h-4 w-4" />
                    Manage Deductions
                </Link>
            </Button>
             <Button asChild variant="outline">
                <Link href="/admin/dashboard/settings/logs">
                    <History className="mr-2 h-4 w-4" />
                    Audit Log Settings
                </Link>
            </Button>
        </div>

        <Card className="border-destructive">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                    <AlertTriangle /> Danger Zone
                </CardTitle>
                <CardDescription>
                    These actions are irreversible. Be absolutely sure before proceeding.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <ActionCard
                    title="Clear All General Users"
                    description="Deletes all users who only have the 'user' role. This is useful for clearing out test or non-student/employee accounts."
                    buttonText="Clear General Users"
                    action={clearGeneralUsers}
                    onActionSuccess={handleActionSuccess}
                />
                 <ActionCard
                    title="Clear All Students"
                    description="Removes the 'student' role and all student-specific data (e.g. student number) from every user. User accounts will NOT be deleted."
                    buttonText="Clear Students"
                    action={clearStudents}
                    onActionSuccess={handleActionSuccess}
                />
                 <ActionCard
                    title="Clear All Employees"
                    description="Removes the 'employee' role and all employee-specific data from every user. User accounts will NOT be deleted."
                    buttonText="Clear Employees"
                    action={clearEmployees}
                    onActionSuccess={handleActionSuccess}
                />
            </CardContent>
        </Card>
      </div>
    </div>
  );
}



'use client';

import * as React from 'react';
import { useState, useEffect, useActionState, useRef } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';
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
    clearClassDetails,
    clearCourseDetails,
    clearFinanceHistory,
    clearCompanyDetails,
    clearSampleDocs,
    clearSystemLogs,
    migratePaymentNumbers,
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
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  onActionSuccess: (message: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction] = useActionState(action, initialActionState);
  const [actor, setActor] = useState({ id: '', name: '', email: '' });
  const { toast } = useToast();
  const submittedRef = useRef(false);

  useEffect(() => {
    const email = localStorage.getItem('loggedInUserEmail');
    if (email) {
      // In a real app, you might fetch the user ID from a session.
      // For now, using email as a stand-in for ID and name.
      setActor({ id: email, name: email, email });
    }
  }, []);

  useEffect(() => {
    if (submittedRef.current) {
        if (state.message) {
            toast({ title: 'Success', description: state.message });
            onActionSuccess(state.message);
            setIsOpen(false);
        }
        if (state.error) {
            toast({ variant: 'destructive', title: 'Error', description: state.error });
            setIsOpen(false);
        }
        submittedRef.current = false; // Reset after handling
    }
  }, [state, toast, onActionSuccess]);

  const handleFormAction = (formData: FormData) => {
    submittedRef.current = true;
    formAction(formData);
  };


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
          <form action={handleFormAction}>
            <input type="hidden" name="actorId" value={actor.id} />
            <input type="hidden" name="actorName" value={actor.name} />
            <input type="hidden" name="actorEmail" value={actor.email} />
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently alter or delete data. Please confirm you wish to proceed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
              <AlertDialogAction type="submit">Yes, proceed</AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}


export default function AdminSettingsPage({ isAdmin }: { isAdmin: boolean }) {
  
  const handleActionSuccess = (message: string) => {
    console.log('Action successful:', message);
  };

  if (!isAdmin) {
    return <AccessDeniedCard />;
  }

  return (
    <div className="space-y-8">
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
                    title="Migrate Payment Numbers"
                    description="One-time action to add 25000 to all existing payment numbers. This should only be run once."
                    buttonText="Migrate Payment Numbers"
                    action={migratePaymentNumbers}
                    onActionSuccess={handleActionSuccess}
                />
                 <ActionCard
                    title="Clear All General Users"
                    description="Deletes all users who only have the 'user' role. Useful for clearing out test accounts."
                    buttonText="Clear General Users"
                    action={clearGeneralUsers}
                    onActionSuccess={handleActionSuccess}
                />
                 <ActionCard
                    title="Clear All Students"
                    description="Removes the 'student' role and all student-specific data from every user. User accounts will NOT be deleted."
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
                 <ActionCard
                    title="Clear All Classes"
                    description="Deletes all scheduled classes. This does not affect enrolled students' profiles."
                    buttonText="Clear Classes"
                    action={clearClassDetails}
                    onActionSuccess={handleActionSuccess}
                />
                <ActionCard
                    title="Clear All Courses"
                    description="Deletes all master courses and their price history. This can have wide-ranging effects."
                    buttonText="Clear Courses"
                    action={clearCourseDetails}
                    onActionSuccess={handleActionSuccess}
                />
                <ActionCard
                    title="Clear Finance History"
                    description="Deletes all payments, refunds, and PSIRA submission records. This will reset all student balances."
                    buttonText="Clear Finance History"
                    action={clearFinanceHistory}
                    onActionSuccess={handleActionSuccess}
                />
                 <ActionCard
                    title="Clear Company Details"
                    description="Deletes your company's information (name, logo, contact details) from the system."
                    buttonText="Clear Company Details"
                    action={clearCompanyDetails}
                    onActionSuccess={handleActionSuccess}
                />
                <ActionCard
                    title="Clear Sample Documents"
                    description="Deletes all uploaded sample documents from the reports section."
                    buttonText="Clear Sample Docs"
                    action={clearSampleDocs}
                    onActionSuccess={handleActionSuccess}
                />
                <ActionCard
                    title="Clear System Audit Logs"
                    description="Deletes all audit log records. This will permanently erase all user and system activity history."
                    buttonText="Clear Audit Logs"
                    action={clearSystemLogs}
                    onActionSuccess={handleActionSuccess}
                />
            </CardContent>
        </Card>
      </div>
  );
}

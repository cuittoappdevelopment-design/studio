

'use client';

import * as React from 'react';
import { useState, useEffect, useActionState, useRef } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Loader2 } from 'lucide-react';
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
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  onActionSuccess: (message: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction] = useActionState(action, initialActionState);
  const [actor, setActor] = useState({ id: '', name: '', email: '' });
  const { toast } = useToast();

  useEffect(() => {
    const email = localStorage.getItem('loggedInUserEmail');
    if (email) {
      // In a real app, you might fetch more user details from this email
      // For now, email is sufficient for logging.
      setActor({ id: email, name: email, email });
    }
  }, []);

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
          <form action={formAction}>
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
    // This could trigger a re-fetch of data if needed, but for now a toast is enough.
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
  );
}

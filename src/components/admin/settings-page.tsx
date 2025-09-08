

'use client';

import * as React from 'react';
import { useState, useEffect, useActionState, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Loader2, Unlock } from 'lucide-react';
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
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Alert } from '../ui/alert';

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

function UnlockStudentDeletionCard() {
    const { toast } = useToast();
    const [isUnlocked, setIsUnlocked] = useState(false);

    useEffect(() => {
        const checkLock = () => {
            const unlocked = localStorage.getItem('isStudentDeletionUnlocked') === 'true';
            setIsUnlocked(unlocked);
        };
        checkLock();
        // Listen for storage changes from other tabs
        window.addEventListener('storage', checkLock);
        return () => window.removeEventListener('storage', checkLock);
    }, []);

    const handleUnlock = () => {
        localStorage.setItem('isStudentDeletionUnlocked', 'true');
        setIsUnlocked(true);
        toast({
            title: 'Student Deletion Unlocked',
            description: 'The "Delete Selected" button on the Students page is now active for this session.',
            duration: 5000,
        });
    };

    return (
        <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <div>
                <h4 className="font-semibold">Bulk Student Deletion</h4>
                <p className="text-sm text-muted-foreground">
                    {isUnlocked
                        ? 'Deletion is currently unlocked. Navigate to the Students page to proceed.'
                        : 'Requires unlocking before use to prevent accidental data loss.'}
                </p>
            </div>
            <Button variant="secondary" onClick={handleUnlock} disabled={isUnlocked}>
                <Unlock className="mr-2 h-4 w-4" />
                {isUnlocked ? 'Unlocked' : 'Unlock'}
            </Button>
        </div>
    );
}

function ActionCard({ title, description, buttonText, action, onActionSuccess, disabled = false }: {
  title: string;
  description: string;
  buttonText: string;
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  onActionSuccess: (message: string) => void;
  disabled?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction] = useActionState(action, initialActionState);
  const [actor, setActor] = useState({ id: '', name: '', email: '' });
  const { toast } = useToast();
  const submittedRef = useRef(false);

  useEffect(() => {
    const email = localStorage.getItem('loggedInUserEmail');
    if (email) {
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
        <Button variant="destructive" onClick={() => setIsOpen(true)} disabled={disabled}>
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

function MigrateButton() {
    const { pending } = useFormStatus();
    return (
        <AlertDialogAction type="submit" disabled={pending}>
            {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Proceed
        </AlertDialogAction>
    );
}

function MigratePaymentsCard() {
    const [isOpen, setIsOpen] = useState(false);
    const [state, formAction] = useActionState(migratePaymentNumbers, initialActionState);
    const [actor, setActor] = useState({ id: '', name: '', email: '' });
    const { toast } = useToast();
    const submittedRef = useRef(false);
    const formRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        const email = localStorage.getItem('loggedInUserEmail');
        if (email) setActor({ id: email, name: email, email });
    }, []);

    useEffect(() => {
        if (submittedRef.current) {
            if (state.message) {
                toast({ title: 'Success', description: state.message });
                setIsOpen(false);
                formRef.current?.reset();
            }
            if (state.error) {
                toast({ variant: 'destructive', title: 'Error', description: state.error });
            }
            submittedRef.current = false;
        }
    }, [state, toast]);

    const handleFormAction = (formData: FormData) => {
        submittedRef.current = true;
        formAction(formData);
    };

    return (
        <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
                <h4 className="font-semibold">Migrate Payment Numbers</h4>
                <p className="text-sm text-muted-foreground">One-time action to add a specified number to all existing payment codes.</p>
            </div>
            <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
                <Button variant="destructive" onClick={() => setIsOpen(true)}>Migrate Payment Numbers</Button>
                <AlertDialogContent>
                    <form action={handleFormAction} ref={formRef}>
                        <input type="hidden" name="actorId" value={actor.id} />
                        <input type="hidden" name="actorName" value={actor.name} />
                        <input type="hidden" name="actorEmail" value={actor.email} />
                        <AlertDialogHeader>
                            <AlertDialogTitle>Migrate Payment Numbers</AlertDialogTitle>
                            <AlertDialogDescription>
                                This is a one-time action. Enter a number to add to all existing payment codes. For example, entering 25000 will change payment code 1 to 25001.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <div className="py-4 space-y-2">
                             {state.error && (
                                <Alert variant="destructive" className="text-left">
                                    <AlertTriangle className="h-4 w-4" />
                                    <p>{state.error}</p>
                                </Alert>
                            )}
                            <Label htmlFor="migrationNumber">Number to Add</Label>
                            <Input id="migrationNumber" name="migrationNumber" type="number" placeholder="e.g., 25000" required />
                        </div>
                        <AlertDialogFooter>
                            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
                            <MigrateButton />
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
                 <UnlockStudentDeletionCard />
                 <MigratePaymentsCard />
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
                    disabled={true}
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

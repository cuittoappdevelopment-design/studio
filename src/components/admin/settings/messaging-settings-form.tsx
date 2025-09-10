
'use client';

import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { getMessagingSettings, updateMessagingSettings, type MessagingSettings, type MessagingSettingsState } from '@/app/admin/dashboard/settings/messaging/actions';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';

const initialState: MessagingSettingsState = { message: null, error: null };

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
            Save Messaging Settings
          </>
        )}
      </Button>
    );
}

function FormSkeleton() {
    return (
        <div className="space-y-6">
            <div className="space-y-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-48" />
            </div>
             <div className="space-y-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-48" />
            </div>
             <div className="space-y-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-48" />
            </div>
             <div className="flex justify-end mt-4">
                <Skeleton className="h-10 w-40" />
            </div>
        </div>
    );
}

export default function MessagingSettingsForm() {
    const [settings, setSettings] = useState<MessagingSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [state, formAction] = useActionState(updateMessagingSettings, initialState);

    useEffect(() => {
        getMessagingSettings().then(data => {
            setSettings(data);
            setLoading(false);
        });
    }, []);

    if (loading) {
        return <FormSkeleton />;
    }

    if (!settings) {
        return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>Could not load settings.</AlertDescription></Alert>;
    }
    
    return (
        <form action={formAction} className="space-y-6">
             {state.error && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{state.error}</AlertDescription>
                </Alert>
            )}
            {state.message && (
                <Alert variant="default" className="bg-green-50 border-green-200 text-green-800">
                    <CheckCircle className="h-4 w-4" />
                    <AlertTitle>Success</AlertTitle>
                    <AlertDescription>{state.message}</AlertDescription>
                </Alert>
            )}

            <RadioGroup name="status" defaultValue={settings.status} className="space-y-4">
                <div className="flex items-start space-x-3 rounded-md border p-4">
                    <RadioGroupItem value="enabled" id="enabled" />
                    <div className="grid gap-1.5 leading-none">
                        <Label htmlFor="enabled" className="cursor-pointer font-semibold">Enabled</Label>
                        <p className="text-sm text-muted-foreground">Both users and administrators can send and receive messages. Public contact form is active.</p>
                    </div>
                </div>
                <div className="flex items-start space-x-3 rounded-md border p-4">
                    <RadioGroupItem value="admin_only" id="admin_only" />
                    <div className="grid gap-1.5 leading-none">
                        <Label htmlFor="admin_only" className="cursor-pointer font-semibold">Admin-to-User Only</Label>
                        <p className="text-sm text-muted-foreground">Administrators can view and initiate conversations, but users cannot see the messaging interface in their dashboard.</p>
                    </div>
                </div>
                <div className="flex items-start space-x-3 rounded-md border p-4">
                    <RadioGroupItem value="disabled" id="disabled" />
                     <div className="grid gap-1.5 leading-none">
                        <Label htmlFor="disabled" className="cursor-pointer font-semibold">Disabled</Label>
                        <p className="text-sm text-muted-foreground">The entire messaging system is turned off. All messaging links and pages are hidden for both users and admins.</p>
                    </div>
                </div>
            </RadioGroup>

            <div className="flex justify-end">
                <SubmitButton />
            </div>
        </form>
    );
}

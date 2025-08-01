
'use client';

import { useState, useEffect, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { getLogSettings, updateLogSettings, type LogSetting, type LogSettingsState } from '@/app/admin/dashboard/settings/actions';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';

const initialState: LogSettingsState = { message: null, error: null };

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
            Save Log Settings
          </>
        )}
      </Button>
    );
}

function FormSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-32 mt-2" />
        </div>
    );
}

export default function LogSettingsForm() {
    const [settings, setSettings] = useState<LogSetting[] | null>(null);
    const [loading, setLoading] = useState(true);
    const [state, formAction] = useActionState(updateLogSettings, initialState);

    useEffect(() => {
        getLogSettings().then(data => {
            setSettings(data);
            setLoading(false);
        });
    }, []);

    if (loading) {
        return <FormSkeleton />;
    }

    if (!settings) {
         return (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>Could not load log settings.</AlertDescription>
            </Alert>
        );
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
                <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <AlertTitle>Success</AlertTitle>
                    <AlertDescription>{state.message}</AlertDescription>
                </Alert>
            )}

            <div className="space-y-4 rounded-md border p-4">
                {settings.map((setting) => (
                    <div key={setting.action} className="flex items-start space-x-3">
                        <Checkbox
                            id={setting.action}
                            name={setting.action}
                            defaultChecked={setting.enabled}
                        />
                        <div className="grid gap-1.5 leading-none">
                            <Label htmlFor={setting.action} className="cursor-pointer font-normal">
                                <span className="font-semibold">{setting.action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
                            </Label>
                             <p className="text-sm text-muted-foreground">
                                {setting.description}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex justify-end">
                <SubmitButton />
            </div>
        </form>
    );
}


'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import LogSettingsForm from '@/components/admin/settings/log-settings-form';


export default function LogSettingsPage() {
  const router = useRouter();

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="mb-4">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Audit Log Settings</CardTitle>
                <CardDescription>
                    Select which actions should be recorded in the System Audit Log.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <LogSettingsForm />
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

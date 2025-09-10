
'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import MessagingSettingsForm from '@/components/admin/settings/messaging-settings-form';

export default function MessagingSettingsPage() {
  const router = useRouter();

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="mb-4">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Settings
            </Button>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Messaging System Settings</CardTitle>
                <CardDescription>
                    Control the availability of the messaging feature for admins and users.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <MessagingSettingsForm />
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

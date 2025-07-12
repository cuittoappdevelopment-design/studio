'use client';

import { useState, useEffect } from 'react';
import SettingsPage from '@/components/admin/settings-page';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import RolesAndPermissions from '@/components/admin/roles-and-permissions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Users } from 'lucide-react';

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

export default function AdminSettingsPage() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Admin Settings</h1>
          <p className="text-muted-foreground mt-1">
            Manage application-wide settings and data.
          </p>
        </div>
        
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline">
                    <Users className="mr-2 h-4 w-4" />
                    View Roles & Responsibilities
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Roles & Responsibilities</DialogTitle>
                    <DialogDescription>
                        A breakdown of what each administrative role can access and manage within the system.
                    </DialogDescription>
                </DialogHeader>
                <RolesAndPermissions />
            </DialogContent>
        </Dialog>

        
        <SettingsPage isAdmin={isAdmin} />
      </div>
    </div>
  );
}

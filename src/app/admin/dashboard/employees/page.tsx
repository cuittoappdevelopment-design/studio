'use client';

import { useState, useEffect } from 'react';
import EmployeeManagement from '@/components/admin/employee-management';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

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

export default function EmployeeManagementPage() {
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

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Employee Management</h1>
          <p className="text-muted-foreground mt-1">
            Add new employees to the system.
          </p>
        </div>
        {role === 'admin' ? <EmployeeManagement /> : <AccessDeniedCard />}
      </div>
    </div>
  );
}

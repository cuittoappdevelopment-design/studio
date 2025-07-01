'use client';

import { useState, useEffect } from 'react';
import EmployeeManagement from '@/components/admin/employee-management';
import { getUsers, type UserData } from '@/app/admin/dashboard/actions';
import EmployeeList from '@/components/admin/employee-list';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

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
  const [employees, setEmployees] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userRole = localStorage.getItem('loggedInUserRole');
    setRole(userRole);
    if (userRole === 'admin') {
      getUsers().then(allUsers => {
          setEmployees(allUsers.filter(user => user.roles.includes('employee')));
          setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, []);

  if (loading) {
      return (
          <div className="p-4 md:p-8">
              <div className="max-w-4xl mx-auto space-y-8">
                  <div>
                      <Skeleton className="h-9 w-1/2" />
                      <Skeleton className="h-5 w-3/4 mt-2" />
                  </div>
                  <Skeleton className="h-10 w-48" />
                  <Skeleton className="h-64 w-full" />
              </div>
          </div>
      )
  }

  const canManage = role === 'admin';
  if (!canManage) {
    return (
      <div className="p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <AccessDeniedCard />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold font-headline">Employee Management</h1>
          <p className="text-muted-foreground mt-1">
            Add, view, and edit employee records.
          </p>
        </div>
        
        <EmployeeManagement />

        <EmployeeList employees={employees} role={role} />
      </div>
    </div>
  );
}

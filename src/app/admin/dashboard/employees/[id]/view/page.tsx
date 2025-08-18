'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getEmployeeById } from '../edit/actions';
import ViewStudentDetails from '@/components/admin/view-student-details';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { getAdminUser, type UserData } from '@/app/admin/dashboard/actions';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    )
}

export default function ViewEmployeePage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : '';
  const [isAdmin, setIsAdmin] = useState(false);
  const [employee, setEmployee] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const adminUser = await getAdminUser();
      const hasAdminRole = adminUser?.roles.includes('admin') ?? false;
      setIsAdmin(hasAdminRole);

      if (hasAdminRole && id) {
        const data = await getEmployeeById(id);
        setEmployee(data);
      }
      setLoading(false);
    }
    fetchData();
  }, [id]);

  if (loading) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <PageSkeleton />
            </div>
        </div>
    )
  }

  if (!isAdmin) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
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
            </div>
        </div>
    );
  }
  
  if (!employee) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <Card>
                    <CardHeader>
                        <CardTitle>Employee Not Found</CardTitle>
                        <CardDescription>
                            The employee you are trying to view does not exist.
                        </CardDescription>
                    </CardHeader>
                     <CardContent>
                        <Button variant="outline" onClick={() => router.back()}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
        </div>
        <ViewStudentDetails 
            student={employee}
            paymentHistory={[]}
            classHistory={[]}
            allResults={{}}
            coursesWithPrices={[]}
            payableHistory={[]}
            viewMode="admin"
        />
      </div>
    </div>
  );
}

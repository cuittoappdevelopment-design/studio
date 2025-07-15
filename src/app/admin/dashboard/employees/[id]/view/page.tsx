
'use server';

import { getEmployeeById } from '../edit/actions';
import ViewStudentDetails from '@/components/admin/view-student-details';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getAdminUser } from '@/app/admin/dashboard/actions';


export default async function ViewEmployeePage({ params }: { params: { id: string } }) {
  const adminUser = await getAdminUser();
  const isAdmin = adminUser?.roles.includes('admin') ?? false;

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
  
  const employee = await getEmployeeById(params.id);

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
                        <Button asChild variant="outline">
                            <Link href="/admin/dashboard/employees">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Employee Management
                            </Link>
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
            <Button asChild variant="outline">
                <Link href="/admin/dashboard/employees">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Employee Management
                </Link>
            </Button>
        </div>
        <ViewStudentDetails 
            student={employee}
            paymentHistory={[]}
            classHistory={[]}
            allResults={{}}
            coursesWithPrices={[]}
            viewMode="admin"
        />
      </div>
    </div>
  );
}

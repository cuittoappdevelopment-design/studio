
import { getStudentById } from '../edit/actions';
import ViewStudentDetails from '@/components/admin/view-student-details';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getAdminUser } from '@/app/admin/dashboard/actions';
import { getPaymentsForStudent } from '@/app/admin/dashboard/finance/actions';
import { getClassesForStudent } from '@/app/admin/dashboard/classes/actions';
import { getAllClassResults } from '@/app/admin/dashboard/classes/[id]/results/actions';
import { getCoursesWithCurrentPrices } from '@/app/admin/dashboard/prices/actions';


export default async function ViewStudentPage({ params }: { params: { id: string } }) {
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
  
  const student = await getStudentById(params.id);

  if (!student) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <Card>
                    <CardHeader>
                        <CardTitle>Student Not Found</CardTitle>
                        <CardDescription>
                            The student you are trying to view does not exist.
                        </CardDescription>
                    </CardHeader>
                     <CardContent>
                        <Button asChild variant="outline">
                            <Link href="/admin/dashboard/students">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Student Management
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
  }

  const paymentHistory = await getPaymentsForStudent(student.id);
  const classHistory = await getClassesForStudent(student.id);
  const allResults = await getAllClassResults();
  const coursesWithPrices = await getCoursesWithCurrentPrices();

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
            <Button asChild variant="outline">
                <Link href="/admin/dashboard/students">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Student Management
                </Link>
            </Button>
        </div>
        <ViewStudentDetails 
            student={student} 
            paymentHistory={paymentHistory} 
            classHistory={classHistory} 
            allResults={allResults}
            coursesWithPrices={coursesWithPrices}
            viewMode="admin"
        />
      </div>
    </div>
  );
}

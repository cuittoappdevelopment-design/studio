
'use server';

import { getUserProfileByEmail } from '../../profile/actions';
import { getStudentDashboardDataForClass } from '../../certificate/[classId]/actions'; // Reusing this action
import { auth } from '@/lib/auth';
import { Card, CardContent } from '@/components/ui/card';
import StudentResultStatement from '@/components/admin/student-result-statement';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

async function checkAuthAndGetEmail() {
  const session = await auth(); 
  return session?.user?.email;
}

export default async function StudentResultsPage({ params }: { params: { classId: string } }) {
  const email = await checkAuthAndGetEmail();
  if (!email) {
    return (
      <div className="p-4 md:p-8 max-w-4xl mx-auto">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Authentication Error</AlertTitle>
          <AlertDescription>You must be logged in to view this page.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const student = await getUserProfileByEmail(email);
  if (!student) {
    return (
      <div className="p-4 md:p-8 max-w-4xl mx-auto">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>User Not Found</AlertTitle>
          <AlertDescription>Could not find a profile for the logged-in user.</AlertDescription>
        </Alert>
      </div>
    );
  }

  // We can reuse the action from the certificate page as it fetches all necessary data
  const { classData, course, studentResults, companyDetails } = await getStudentDashboardDataForClass(student.id, params.classId);

  if (!classData || !course || !studentResults) {
    return (
      <div className="p-4 md:p-8 max-w-4xl mx-auto">
        <div className="mb-4 print:hidden">
          <Button asChild variant="outline">
            <Link href="/dashboard/class-history">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Class History
            </Link>
          </Button>
        </div>
        <Card>
          <CardContent className="p-6">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Data Not Found</AlertTitle>
              <AlertDescription>
                Could not load the statement of results for this class. Please ensure results are captured.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 bg-muted/20 min-h-screen">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="print:hidden">
          <Button asChild variant="outline">
            <Link href="/dashboard/class-history">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Class History
            </Link>
          </Button>
        </div>
        <div className="statement-container" data-student-id={student.id}>
             <StudentResultStatement
                student={{
                    studentId: student.id,
                    studentName: student.name,
                    studentNumber: student.studentNumber,
                    identityNumber: student.identityNumber,
                    enrolledAt: ''
                }}
                classData={classData}
                course={course}
                companyDetails={companyDetails}
                studentResults={studentResults}
                classModuleAverages={{}} // Class averages not needed for student view
            />
        </div>
      </div>
    </div>
  );
}


'use server';

import { getUserProfileByEmail } from '../../profile/actions';
import { getStudentDashboardDataForClass } from './actions';
import { auth } from '@/lib/auth'; // Assuming you have an auth setup
import { Card, CardContent } from '@/components/ui/card';
import CourseCertificate from '@/components/admin/course-certificate';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import type { EnrolledStudent } from '@/app/admin/dashboard/classes/actions';

async function checkAuthAndGetEmail() {
  // This is a placeholder for your actual authentication logic.
  // In a real app, you would use your auth provider (e.g., NextAuth.js, Clerk, Firebase Auth)
  // to get the session and the user's email securely on the server.
  const session = await auth(); 
  return session?.user?.email;
}

export default async function CertificatePage({ params }: { params: { classId: string } }) {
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

  const { classData, course, companyDetails, hasPassed } = await getStudentDashboardDataForClass(student.id, params.classId);

  if (!classData || !course) {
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
                Could not load the necessary data to generate the certificate for this class. Please ensure results are captured.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  const enrolledStudentInfo: EnrolledStudent | undefined = classData.enrolledStudents.find(s => s.studentId === student.id);
  
  if (!enrolledStudentInfo) {
    return (
        <div className="p-4 md:p-8 max-w-4xl mx-auto">
             <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Enrollment Error</AlertTitle>
              <AlertDescription>You are not enrolled in this class.</AlertDescription>
            </Alert>
        </div>
    )
  }

  return (
    <div className="bg-muted/40 p-4 sm:p-8 print:bg-white">
        <div className="max-w-4xl mx-auto space-y-4">
            <div className="print:hidden">
                <Button asChild variant="outline">
                    <Link href="/dashboard/class-history">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Class History
                    </Link>
                </Button>
            </div>
            {!hasPassed && (
                 <Alert variant="destructive" className="print:hidden">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Warning: Course Not Passed</AlertTitle>
                    <AlertDescription>
                        You have not yet passed this course. This certificate is for preview purposes only and is not official.
                    </AlertDescription>
                </Alert>
            )}
            <CourseCertificate
                student={enrolledStudentInfo}
                classData={classData}
                course={course}
                companyDetails={companyDetails}
            />
        </div>
    </div>
  );
}

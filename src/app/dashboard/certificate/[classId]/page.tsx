
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { getUserProfileByEmail } from '../../profile/actions';
import { getStudentDashboardDataForClass } from './actions';
import { Card, CardContent } from '@/components/ui/card';
import CourseCertificate from '@/components/admin/course-certificate';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { EnrolledStudent, ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { CompanyDetails } from '@/app/admin/dashboard/company/actions';

function CertificateSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[500px] w-full" />
        </div>
    );
}

type FetchedData = {
    classData: ClassData | null;
    course: Course | null;
    companyDetails: CompanyDetails | null;
}

export default function CertificatePage() {
  const params = useParams();
  const classId = params.classId as string;

  const [studentProfile, setStudentProfile] = useState<UserData | null>(null);
  const [data, setData] = useState<FetchedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCertificateData = async () => {
        if (!classId) {
            setError('Invalid class ID.');
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const email = localStorage.getItem('loggedInUserEmail');
            if (!email) {
                throw new Error('Authentication error. You must be logged in to view this page.');
            }
            
            const profile = await getUserProfileByEmail(email);
            if (!profile) {
                throw new Error('Could not find a profile for the logged-in user.');
            }
            setStudentProfile(profile);

            // Fetch only necessary data, studentResults are not used on certificate
            const { classData, course, companyDetails } = await getStudentDashboardDataForClass(profile.id, classId);

             if (!classData || !course) {
                throw new Error('Could not load the necessary data to generate the certificate for this class.');
            }
            
            setData({ classData, course, companyDetails });

        } catch (e) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred.');
        } finally {
            setLoading(false);
        }
    };

    fetchCertificateData();
  }, [classId]);

  if (loading) {
    return (
         <div className="p-4 md:p-8 max-w-4xl mx-auto">
            <CertificateSkeleton />
        </div>
    )
  }

  if (error) {
     return (
      <div className="p-4 md:p-8 max-w-4xl mx-auto">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
         <Button asChild variant="outline" className="mt-4">
            <Link href="/dashboard/class-history">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Class History
            </Link>
        </Button>
      </div>
    );
  }

  if (!data || !studentProfile) {
    return null; // Should be covered by error state
  }

  const studentForCertificate: EnrolledStudent = {
      studentId: studentProfile.id,
      studentName: studentProfile.name,
      studentNumber: studentProfile.studentNumber,
      identityNumber: studentProfile.identityNumber,
      enrolledAt: '', // Not used on certificate, can be empty
  };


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
            <CourseCertificate
                student={studentForCertificate}
                classData={data.classData!}
                course={data.course!}
                companyDetails={data.companyDetails}
            />
        </div>
    </div>
  );
}

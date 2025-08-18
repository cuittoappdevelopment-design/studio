
'use server';

import { getClassById } from '../../actions';
import { getCourseById } from '../../../courses/actions';
import { getCompanyDetails } from '../../../company/actions';
import CourseCertificate from '@/components/admin/course-certificate';
import PrintAllButton from '@/components/admin/print-all-button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { getUsers } from '../../../actions';

export default async function ClassCertificatesPage({ params }: { params: { id: string }}) {
    if (!params.id) {
        return <div>Invalid class ID.</div>;
    }
    
    const classData = await getClassById(params.id);
    
    if (!classData) {
        return (
            <div className="p-4 md:p-8 max-w-7xl mx-auto">
                 <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/classes">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Class Management
                        </Link>
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>Class Not Found</CardTitle>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    const [course, companyDetails, allUsers] = await Promise.all([
        getCourseById(classData.courseId),
        getCompanyDetails(),
        getUsers(),
    ]);

    if (!course) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Course Data Missing</AlertTitle>
                    <AlertDescription>The course associated with this class could not be found. Certificates cannot be generated.</AlertDescription>
                </Alert>
                <Button asChild variant="outline" className="mt-4">
                    <Link href={`/admin/dashboard/classes/${classData.id}`}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Class Management
                    </Link>
                </Button>
            </div>
        );
    }
    
    const instructor = allUsers.find(u => u.id === classData.instructorId);
    const trainingManager = allUsers.find(u => u.id === classData.trainingManagerId);

    return (
        <div className="bg-muted/40 p-4 sm:p-8 print:bg-white">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex justify-between items-center print:hidden">
                    <div className="space-y-1">
                        <h1 className="text-3xl font-bold font-headline">Student Certificates</h1>
                        <p className="text-muted-foreground">
                            Generated certificates for class #{classData.classIdNumber} - {classData.courseName}
                        </p>
                    </div>
                     <div className="flex items-center gap-2">
                        <Button asChild variant="outline">
                            <Link href={`/admin/dashboard/classes/${classData.id}`}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Class
                            </Link>
                        </Button>
                        <PrintAllButton />
                    </div>
                </div>

                {classData.enrolledStudents.length > 0 ? (
                    <div className="space-y-12">
                        {classData.enrolledStudents.map(student => (
                            <div key={student.studentId} className="certificate-wrapper">
                                <CourseCertificate 
                                    student={student}
                                    classData={classData}
                                    course={course}
                                    companyDetails={companyDetails}
                                    instructor={instructor}
                                    trainingManager={trainingManager}
                                />
                            </div>
                        ))}
                    </div>
                ) : (
                    <Card className="print:hidden">
                        <CardContent className="p-8 text-center text-muted-foreground">
                            No students were enrolled in this class to generate certificates for.
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}

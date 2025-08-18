

'use server';

import { getClassById } from '../../actions';
import { getCompanyDetails } from '../../../company/actions';
import StudentNameList from '@/components/admin/student-name-list';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getUsers } from '../../../actions';
import type { UserData } from '../../../actions';

export default async function ClassNameListPage({ params }: { params: { id: string }}) {
    if (!params.id) {
        return <div>Invalid class ID.</div>;
    }
    
    const [classData, allUsers] = await Promise.all([
        getClassById(params.id),
        getUsers(),
    ]);
    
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
    
    const companyDetails = await getCompanyDetails();
    
    const instructor = allUsers.find(u => u.id === classData.instructorId);
    const trainingManager = allUsers.find(u => u.id === classData.trainingManagerId);
    
    // Enrich enrolled students with full user data
    const enrolledStudentsWithDetails = classData.enrolledStudents.map(enrolledStudent => {
        const fullDetails = allUsers.find(u => u.id === enrolledStudent.studentId);
        return {
            ...enrolledStudent,
            cellNumber: fullDetails?.cellNumber,
            address: fullDetails?.address,
        };
    });

    return (
        <div className="bg-muted/40 p-4 sm:p-8 print:bg-white">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="print:hidden mb-4">
                    <Button asChild variant="outline">
                        <Link href={`/admin/dashboard/classes/${classData.id}`}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Class
                        </Link>
                    </Button>
                </div>
                <StudentNameList
                    classData={{ ...classData, enrolledStudents: enrolledStudentsWithDetails }}
                    companyDetails={companyDetails}
                    instructor={instructor}
                    trainingManager={trainingManager}
                />
            </div>
        </div>
    );
}

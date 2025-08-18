
'use server';

import { getClassById } from '../../actions';
import { getCompanyDetails } from '../../../company/actions';
import StudentRollSheet from '@/components/admin/student-roll-sheet';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default async function ClassRollSheetPage({ params }: { params: { id: string }}) {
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
    
    const companyDetails = await getCompanyDetails();
    
    const instructor = { name: classData.instructorName };
    const trainingManager = { name: classData.trainingManagerName };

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
                <StudentRollSheet
                    classData={classData}
                    companyDetails={companyDetails}
                    instructor={instructor}
                    trainingManager={trainingManager}
                />
            </div>
        </div>
    );
}

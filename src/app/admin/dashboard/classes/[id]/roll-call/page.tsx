
'use server';

import { getClassById } from '../../actions';
import { getRollCallForDate } from './actions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, UserCheck } from 'lucide-react';
import { format } from 'date-fns';
import RollCallForm from '@/components/admin/roll-call-form';
import BackButton from '@/components/admin/back-button';

export default async function RollCallPage({ params }: { params: { id: string }}) {
    if (!params.id) {
        return <div>Invalid class ID.</div>;
    }
    
    const today = format(new Date(), 'yyyy-MM-dd');
    
    const [classData, attendanceData] = await Promise.all([
        getClassById(params.id),
        getRollCallForDate(params.id, today),
    ]);
    
    if (!classData) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <BackButton />
                    <Card className="mt-4">
                        <CardHeader>
                            <CardTitle>Class Not Found</CardTitle>
                            <CardDescription>The class you are trying to manage does not exist.</CardDescription>
                        </CardHeader>
                    </Card>
                </div>
            </div>
        );
    }
    
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <BackButton />
                </div>
                
                <div>
                    <div className="flex items-center gap-4">
                        <h1 className="text-3xl font-bold font-headline">Roll Call</h1>
                        <UserCheck className="h-8 w-8" />
                    </div>
                    <p className="text-muted-foreground mt-1">
                        Taking attendance for class #{classData.classIdNumber} - {classData.courseName}
                    </p>
                </div>

                <RollCallForm 
                    classData={classData}
                    initialAttendanceData={attendanceData}
                    date={today}
                />
            </div>
        </div>
    );
}

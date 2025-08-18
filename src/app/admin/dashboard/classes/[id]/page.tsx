
'use server';

import { getClassById, type ClassData } from '../actions';
import { getCourseById } from '../../courses/actions';
import { getUsers } from '../../actions';
import ClassManagementView from '@/components/admin/class-management-view';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Clock, CheckCircle, Lock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { isBefore, isAfter, parseISO, endOfDay, addDays } from 'date-fns';
import BackButton from '@/components/admin/back-button';
import { getCurrentPsiraReportPrice } from '../../psira-prices/actions';

function getStatus(classData: ClassData): { text: 'Upcoming' | 'Active' | 'Completed'; icon: React.ReactNode; className: string; isLocked: boolean; } {
    const now = new Date();
    const start = parseISO(classData.startDate);
    const end = endOfDay(parseISO(classData.endDate));
    const isPastDayTwo = isAfter(now, addDays(start, 2));
    const isLocked = classData.isEnrollmentLocked || isPastDayTwo;

    if (isBefore(now, start)) {
        return { text: 'Upcoming', icon: <Clock className="mr-2 h-4 w-4" />, className: 'bg-yellow-100 text-yellow-800', isLocked: false };
    }
    if (isAfter(now, end)) {
        return { text: 'Completed', icon: <CheckCircle className="mr-2 h-4 w-4" />, className: 'bg-green-100 text-green-800', isLocked: true };
    }
    
    return { text: 'Active', icon: <Clock className="mr-2 h-4 w-4" />, className: 'bg-blue-100 text-blue-800', isLocked };
}


export default async function ManageClassPage({ params }: { params: { id: string }}) {
    if (!params.id) {
        return <div>Invalid class ID.</div>;
    }
    const classData = await getClassById(params.id);
    
    if (!classData) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <Card>
                        <CardHeader>
                            <CardTitle>Class Not Found</CardTitle>
                            <CardDescription>
                                The class you are trying to manage does not exist.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <BackButton />
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }
    
    const course = await getCourseById(classData.courseId);

    if (!course) {
         return (
            <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <Card>
                        <CardHeader>
                            <CardTitle>Course Not Found</CardTitle>
                            <CardDescription>
                                The course associated with this class could not be found. It may have been deleted.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <BackButton />
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }
    
    const [allUsers, currentPsiraPrice] = await Promise.all([
        getUsers(),
        getCurrentPsiraReportPrice()
    ]);
    
    const allStudents = allUsers.filter(u => u.roles.includes('student'));
    const allInstructors = allUsers.filter(u => u.roles.includes('employee') && u.isInstructor);
    const allTrainingManagers = allUsers.filter(u => u.roles.includes('employee') && u.isTrainingManager);

    const status = getStatus(classData);
    const isCompleted = status.text === 'Completed';

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-4">
                    <BackButton />
                </div>
                
                 <div>
                    <div className="flex items-center gap-4">
                        <h1 className="text-3xl font-bold font-headline">{classData.courseName}</h1>
                        <Badge variant="outline" className="text-lg">#{classData.classIdNumber}</Badge>
                        <Badge variant="secondary" className="text-lg">{classData.classCode}</Badge>
                        <Badge variant="outline" className={`${status.className} text-lg`}>
                            {status.icon}
                            {status.text}
                            {status.isLocked && <Lock className="ml-2 h-4 w-4" />}
                        </Badge>
                    </div>
                    <p className="text-muted-foreground mt-1">
                        Manage class details and student enrollment.
                    </p>
                </div>

                <ClassManagementView
                    classData={classData}
                    course={course}
                    allStudents={allStudents}
                    allInstructors={allInstructors}
                    allTrainingManagers={allTrainingManagers}
                    isCompleted={isCompleted}
                    currentPsiraPrice={currentPsiraPrice}
                />
            </div>
        </div>
    );
}


'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { getClassById, type ClassData } from '../../actions';
import { getRollCallForDate, type RollCallData } from './actions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, UserCheck, AlertCircle } from 'lucide-react';
import { format, parseISO, isWithinInterval, startOfDay } from 'date-fns';
import RollCallForm from '@/components/admin/roll-call-form';
import BackButton from '@/components/admin/back-button';
import { Calendar } from '@/components/ui/calendar';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <div>
                <Skeleton className="h-10 w-24" />
                <div className="mt-8">
                    <Skeleton className="h-9 w-1/2" />
                    <Skeleton className="h-5 w-3/4 mt-1" />
                </div>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-1">
                    <Skeleton className="h-80 w-full" />
                </div>
                <div className="md:col-span-2">
                    <Skeleton className="h-96 w-full" />
                </div>
            </div>
        </div>
    );
}

export default function RollCallPage() {
    const params = useParams();
    const id = typeof params.id === 'string' ? params.id : '';

    const [classData, setClassData] = useState<ClassData | null>(null);
    const [attendanceData, setAttendanceData] = useState<RollCallData | null>(null);
    const [selectedDate, setSelectedDate] = useState<Date | undefined>();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (id) {
            getClassById(id).then(data => {
                if (data) {
                    setClassData(data);
                    // Default to class start date if it exists
                    setSelectedDate(startOfDay(parseISO(data.startDate)));
                } else {
                    setError('Class not found.');
                }
            });
        }
    }, [id]);
    
    useEffect(() => {
        if (id && selectedDate) {
            setLoading(true);
            const dateString = format(selectedDate, 'yyyy-MM-dd');
            getRollCallForDate(id, dateString).then(data => {
                setAttendanceData(data);
                setLoading(false);
            }).catch(() => {
                setError('Failed to fetch attendance data.');
                setLoading(false);
            });
        }
    }, [id, selectedDate]);

    if (!classData && !error) {
        return (
            <div className="p-4 md:p-8 max-w-6xl mx-auto">
                 <PageSkeleton />
            </div>
        )
    }

    if (error) {
         return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <BackButton />
                <Card className="mt-4">
                    <CardHeader>
                        <CardTitle>Error</CardTitle>
                        <CardDescription>{error}</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }
    
    const classStartDate = startOfDay(parseISO(classData!.startDate));
    const classEndDate = startOfDay(parseISO(classData!.endDate));
    
    const isDateValid = selectedDate ? isWithinInterval(selectedDate, { start: classStartDate, end: classEndDate }) : false;

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-4">
                    <BackButton />
                </div>
                
                <div>
                    <div className="flex items-center gap-4">
                        <h1 className="text-3xl font-bold font-headline">Roll Call</h1>
                        <UserCheck className="h-8 w-8" />
                    </div>
                    <p className="text-muted-foreground mt-1">
                        Taking attendance for class #{classData!.classIdNumber} - {classData!.courseName}
                    </p>
                </div>
                
                <div className="grid md:grid-cols-3 gap-8 items-start">
                    <div className="md:col-span-1">
                        <Card>
                            <CardHeader>
                                <CardTitle>Select Date</CardTitle>
                                <CardDescription>Class runs from {format(classStartDate, 'PPP')} to {format(classEndDate, 'PPP')}.</CardDescription>
                            </CardHeader>
                            <CardContent className="flex justify-center">
                                <Calendar
                                    mode="single"
                                    selected={selectedDate}
                                    onSelect={setSelectedDate}
                                    fromDate={classStartDate}
                                    toDate={classEndDate}
                                    initialFocus
                                    defaultMonth={classStartDate}
                                />
                            </CardContent>
                        </Card>
                    </div>
                    <div className="md:col-span-2">
                        {loading && <Skeleton className="h-96 w-full" />}
                        {!loading && attendanceData && isDateValid && (
                            <RollCallForm 
                                classData={classData!}
                                initialAttendanceData={attendanceData}
                                date={format(selectedDate!, 'yyyy-MM-dd')}
                                key={format(selectedDate!, 'yyyy-MM-dd')}
                            />
                        )}
                         {!isDateValid && (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Invalid Date Selected</AlertTitle>
                                <AlertDescription>
                                    Please select a date within the class duration ({format(classStartDate, 'PPP')} to {format(classEndDate, 'PPP')}) to take attendance.
                                </AlertDescription>
                            </Alert>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

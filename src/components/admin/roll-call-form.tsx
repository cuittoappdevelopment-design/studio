
'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { saveRollCall, type RollCallState, type RollCallData } from '@/app/admin/dashboard/classes/[id]/roll-call/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { format, parseISO, isWithinInterval, startOfDay } from 'date-fns';
import { cn } from '@/lib/utils';

type AttendanceStatus = 'present' | 'absent' | 'late';

type AttendanceState = {
    [studentId: string]: {
        status: AttendanceStatus;
        reason?: string;
    };
};

const initialState: RollCallState = {
    message: null,
    error: null,
};

function SubmitButton({ disabled }: { disabled?: boolean }) {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" disabled={pending || disabled}>
            {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {pending ? 'Saving...' : 'Save Attendance'}
        </Button>
    );
}

interface RollCallFormProps {
    classData: ClassData;
    initialAttendanceData: RollCallData;
    date: string;
}

export default function RollCallForm({ classData, initialAttendanceData, date }: RollCallFormProps) {
    const saveRollCallWithIds = saveRollCall.bind(null, classData.id, date);
    const [state, formAction] = useActionState(saveRollCallWithIds, initialState);
    
    const [attendance, setAttendance] = useState<AttendanceState>(() => {
        const initial: AttendanceState = {};
        classData.enrolledStudents.forEach(student => {
            const existingRecord = initialAttendanceData[student.studentId];
            initial[student.studentId] = {
                status: existingRecord?.status || 'present',
                reason: existingRecord?.reason || '',
            };
        });
        return initial;
    });
    
    const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
        setAttendance(prev => ({
            ...prev,
            [studentId]: { ...prev[studentId], status }
        }));
    };
    
    const handleReasonChange = (studentId: string, reason: string) => {
        setAttendance(prev => ({
            ...prev,
            [studentId]: { ...prev[studentId], reason }
        }));
    };

    const classStartDate = startOfDay(parseISO(classData.startDate));
    const classEndDate = startOfDay(parseISO(classData.endDate));
    const currentDate = startOfDay(parseISO(date));
    const isDateValid = isWithinInterval(currentDate, { start: classStartDate, end: classEndDate });


    return (
        <Card>
            <form action={formAction}>
                <CardHeader>
                    <CardTitle>Attendance for {format(parseISO(date), 'PPP')}</CardTitle>
                    <CardDescription>Mark student attendance for the day.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {state.error && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>}
                    {state.message && <Alert><CheckCircle className="h-4 w-4" /><AlertTitle>Success</AlertTitle><AlertDescription>{state.message}</AlertDescription></Alert>}

                    {classData.enrolledStudents.length === 0 ? (
                        <p className="text-muted-foreground text-center py-4">No students enrolled in this class.</p>
                    ) : (
                        classData.enrolledStudents.map(student => (
                            <div key={student.studentId} className="border p-4 rounded-md space-y-4">
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                                    <div>
                                        <p className="font-medium">{student.studentName}</p>
                                        <p className="text-sm text-muted-foreground">{student.studentNumber}</p>
                                    </div>
                                    <RadioGroup
                                        name={`attendance[${student.studentId}][status]`}
                                        value={attendance[student.studentId]?.status || 'present'}
                                        onValueChange={(value) => handleStatusChange(student.studentId, value as AttendanceStatus)}
                                        className="flex items-center gap-4 sm:gap-6 mt-2 sm:mt-0"
                                    >
                                        <div className="flex items-center space-x-2">
                                            <RadioGroupItem value="present" id={`present-${student.studentId}`} />
                                            <Label htmlFor={`present-${student.studentId}`} className="font-normal cursor-pointer">Present</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <RadioGroupItem value="absent" id={`absent-${student.studentId}`} />
                                            <Label htmlFor={`absent-${student.studentId}`} className="font-normal cursor-pointer">Absent</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <RadioGroupItem value="late" id={`late-${student.studentId}`} />
                                            <Label htmlFor={`late-${student.studentId}`} className="font-normal cursor-pointer">Late</Label>
                                        </div>
                                    </RadioGroup>
                                </div>
                                {(attendance[student.studentId]?.status === 'absent' || attendance[student.studentId]?.status === 'late') && (
                                    <div className="space-y-2">
                                        <Label htmlFor={`reason-${student.studentId}`} className="text-xs">Reason for Absence/Lateness</Label>
                                        <Input
                                            id={`reason-${student.studentId}`}
                                            name={`attendance[${student.studentId}][reason]`}
                                            placeholder="e.g., Doctor's appointment"
                                            value={attendance[student.studentId]?.reason || ''}
                                            onChange={(e) => handleReasonChange(student.studentId, e.target.value)}
                                        />
                                    </div>
                                )}
                            </div>
                        ))
                    )}

                </CardContent>
                {classData.enrolledStudents.length > 0 && (
                    <CardFooter>
                        <SubmitButton disabled={!isDateValid} />
                    </CardFooter>
                )}
            </form>
        </Card>
    )
}


'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, PlusCircle, AlertCircle, CheckCircle, Calendar as CalendarIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addClass, type ClassActionState } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, add, addBusinessDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding Class...
        </>
      ) : (
        <>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Class
        </>
      )}
    </Button>
  );
}

const initialState: ClassActionState = {
  message: null,
  error: null,
  errors: {},
};

type AddClassFormProps = {
    courses: Course[];
    instructors: UserData[];
    trainingManagers: UserData[];
}

export default function AddClassForm({ courses, instructors, trainingManagers }: AddClassFormProps) {
    const [isFormVisible, setIsFormVisible] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction] = useActionState(addClass, initialState);
    
    const [startDate, setStartDate] = useState<Date | undefined>();
    const [durationWeeks, setDurationWeeks] = useState<number>(0);
    const [durationDays, setDurationDays] = useState<number>(0);
    const [dayType, setDayType] = useState<'consecutive' | 'working'>('working');
    const [endDate, setEndDate] = useState<string | null>(null);

    const [selectedCourseId, setSelectedCourseId] = useState<string>('');
    const [classroomNumber, setClassroomNumber] = useState<string>('');
    const [generatedClassCode, setGeneratedClassCode] = useState<string>('');

    useEffect(() => {
        if (state.message) {
            formRef.current?.reset();
            setStartDate(undefined);
            setDurationWeeks(0);
            setDurationDays(0);
            setDayType('working');
            setSelectedCourseId('');
            setClassroomNumber('');
            setGeneratedClassCode('');
            setIsFormVisible(false);
        }
    }, [state.message]);

    useEffect(() => {
        if (startDate && (durationWeeks > 0 || durationDays > 0)) {
             let newEndDate: Date;
            if (dayType === 'consecutive') {
                const totalDays = durationWeeks * 7 + durationDays;
                newEndDate = add(startDate, { days: Math.max(0, totalDays - 1) });
            } else { // 'working'
                const totalBusinessDays = durationWeeks * 5 + durationDays;
                newEndDate = addBusinessDays(startDate, Math.max(0, totalBusinessDays - 1));
            }
            setEndDate(format(newEndDate, 'PPP'));
        } else {
            setEndDate(null);
        }
    }, [startDate, durationWeeks, durationDays, dayType]);

    useEffect(() => {
        if (selectedCourseId && startDate) {
            const course = courses.find(c => c.id === selectedCourseId);
            if (!course) {
                setGeneratedClassCode('');
                return;
            }
            const courseCode = course.courseCode?.toUpperCase() || 'COURSE';
            const formattedDate = format(startDate, 'ddMMyyyy');
            
            const classCodeParts = [courseCode];
            const trimmedClassroom = classroomNumber.trim();
            if (trimmedClassroom) {
                classCodeParts.push(trimmedClassroom);
            }
            classCodeParts.push(formattedDate);
            
            setGeneratedClassCode(classCodeParts.join('-'));
        } else {
            setGeneratedClassCode('');
        }
    }, [selectedCourseId, classroomNumber, startDate, courses]);

    if (!isFormVisible) {
        return (
            <Button onClick={() => setIsFormVisible(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Create New Class
            </Button>
        );
    }

    return (
        <Card>
            <form ref={formRef} action={formAction}>
                <CardHeader>
                    <CardTitle>Create a New Class</CardTitle>
                    <CardDescription>
                        Schedule a new class offering for a specific course, instructor, and duration.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {state?.error && (
                        <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{state.error}</AlertDescription>
                        </Alert>
                    )}
                    {state?.message && (
                        <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        <AlertTitle>Success</AlertTitle>
                        <AlertDescription>{state.message}</AlertDescription>
                        </Alert>
                    )}
                    
                    <div className="space-y-2">
                        <Label htmlFor="courseId">Course</Label>
                        <Select name="courseId" required onValueChange={setSelectedCourseId} value={selectedCourseId || undefined}>
                            <SelectTrigger id="courseId">
                                <SelectValue placeholder="Select a course" />
                            </SelectTrigger>
                            <SelectContent>
                                {courses.map((course) => (
                                    <SelectItem key={course.id} value={course.id}>
                                        {course.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {state.errors?.courseId && <p className="text-sm font-medium text-destructive">{state.errors.courseId[0]}</p>}
                    </div>

                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="classroomNumber">Classroom Number</Label>
                            <Input 
                                id="classroomNumber" 
                                name="classroomNumber" 
                                placeholder="e.g., 101"
                                value={classroomNumber}
                                onChange={(e) => setClassroomNumber(e.target.value)}
                                required
                            />
                            {state.errors?.classroomNumber && <p className="text-sm font-medium text-destructive">{state.errors.classroomNumber[0]}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="classCode_display">Class Code</Label>
                            <Input 
                                id="classCode_display" 
                                name="classCode_display"
                                placeholder="Auto-generated..."
                                value={generatedClassCode}
                                disabled
                            />
                            <input type="hidden" name="classCode" value={generatedClassCode} />
                            <p className="text-sm text-muted-foreground">Auto-generated from course, classroom, and date.</p>
                            {state.errors?.classCode && <p className="text-sm font-medium text-destructive">{state.errors.classCode[0]}</p>}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="startDate">Start Date</Label>
                        <Input type="hidden" name="startDate" value={startDate ? format(startDate, 'yyyy-MM-dd') : ''} />
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                id="startDate"
                                variant={"outline"}
                                className={cn(
                                "w-full justify-start text-left font-normal",
                                !startDate && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {startDate ? format(startDate, "PPP") : <span>Pick a date</span>}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={startDate}
                                onSelect={setStartDate}
                                initialFocus
                            />
                            </PopoverContent>
                        </Popover>
                        {state.errors?.startDate && <p className="text-sm font-medium text-destructive">{state.errors.startDate[0]}</p>}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label>Duration</Label>
                            <div className="flex items-center gap-4">
                                <div className="flex-1 space-y-1.5">
                                    <Label htmlFor="durationWeeks" className="text-xs text-muted-foreground">Weeks</Label>
                                    <Input id="durationWeeks" name="durationWeeks" type="number" min="0" defaultValue="0" onChange={(e) => setDurationWeeks(parseInt(e.target.value) || 0)} />
                                </div>
                                <div className="flex-1 space-y-1.5">
                                    <Label htmlFor="durationDays" className="text-xs text-muted-foreground">Days</Label>
                                    <Input id="durationDays" name="durationDays" type="number" min="0" defaultValue="0" onChange={(e) => setDurationDays(parseInt(e.target.value) || 0)} />
                                </div>
                            </div>
                            {(state.errors?.durationWeeks || state.errors?.durationDays) && <p className="text-sm font-medium text-destructive">{state.errors.durationWeeks?.[0] || state.errors.durationDays?.[0]}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label>Calculate duration using</Label>
                             <RadioGroup 
                                name="dayType"
                                value={dayType} 
                                onValueChange={(value) => setDayType(value as 'consecutive' | 'working')}
                                className="flex items-center gap-4 pt-2"
                            >
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="working" id="r-working" />
                                    <Label htmlFor="r-working" className="cursor-pointer">Working Days</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="consecutive" id="r-consecutive" />
                                    <Label htmlFor="r-consecutive" className="cursor-pointer">Consecutive Days</Label>
                                </div>
                            </RadioGroup>
                        </div>
                    </div>


                     {endDate && (
                        <div className="space-y-2 rounded-md border bg-muted p-3">
                            <Label>Calculated End Date</Label>
                            <p className="font-medium">{endDate}</p>
                        </div>
                    )}
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="classCapacity">Class Capacity</Label>
                            <Input id="classCapacity" name="classCapacity" type="number" placeholder="e.g., 25" required min="1" defaultValue="20" />
                            {state.errors?.classCapacity && <p className="text-sm font-medium text-destructive">{state.errors.classCapacity[0]}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="instructorId">Instructor</Label>
                             <Select name="instructorId" required>
                                <SelectTrigger id="instructorId">
                                    <SelectValue placeholder="Select an instructor" />
                                </SelectTrigger>
                                <SelectContent>
                                    {instructors.map((instructor) => (
                                        <SelectItem key={instructor.id} value={instructor.id}>
                                            {instructor.name} ({instructor.employeeNumber || 'No number'})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {state.errors?.instructorId && <p className="text-sm font-medium text-destructive">{state.errors.instructorId[0]}</p>}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="trainingManagerId">Training Manager</Label>
                         <Select name="trainingManagerId" required>
                            <SelectTrigger id="trainingManagerId">
                                <SelectValue placeholder="Select a training manager" />
                            </SelectTrigger>
                            <SelectContent>
                                {trainingManagers.map((manager) => (
                                    <SelectItem key={manager.id} value={manager.id}>
                                        {manager.name} ({manager.employeeNumber || 'No number'})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {state.errors?.trainingManagerId && <p className="text-sm font-medium text-destructive">{state.errors.trainingManagerId[0]}</p>}
                    </div>

                </CardContent>
                <CardFooter className="flex items-center gap-4">
                    <SubmitButton />
                    <Button variant="ghost" type="button" onClick={() => setIsFormVisible(false)}>
                        Cancel
                    </Button>
                </CardFooter>
            </form>
        </Card>
    );
}

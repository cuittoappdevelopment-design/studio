
'use client';

import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, AlertCircle, CheckCircle, Calendar as CalendarIcon, Pencil, Eye, Edit } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { updateClass, type ClassActionState, type ClassData } from '@/app/admin/dashboard/classes/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, add, addBusinessDays, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';


function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save Changes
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

export default function EditClassForm({ classData, course, instructors, trainingManagers, isCompleted }: { classData: ClassData, course: Course, instructors: UserData[], trainingManagers: UserData[], isCompleted: boolean }) {
  const [isEditing, setIsEditing] = useState(false);
  const updateClassAction = updateClass.bind(null, classData.id);
  const [state, formAction] = useActionState(updateClassAction, initialState);
  
  const [startDate, setStartDate] = useState<Date | undefined>(classData.startDate ? parseISO(classData.startDate) : undefined);
  const [durationWeeks, setDurationWeeks] = useState<number>(classData.durationWeeks);
  const [durationDays, setDurationDays] = useState<number>(classData.durationDays);
  const [dayType, setDayType] = useState<'consecutive' | 'working'>(classData.dayType);
  const [endDate, setEndDate] = useState<string | null>(null);

  const [classroomNumber, setClassroomNumber] = useState<string>(classData.classroomNumber);
  const [generatedClassCode, setGeneratedClassCode] = useState<string>(classData.classCode);

  const instructor = instructors.find(i => i.id === classData.instructorId);
  const trainingManager = trainingManagers.find(m => m.id === classData.trainingManagerId);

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
    if (course && startDate) {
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
  }, [course, classroomNumber, startDate]);
  
  useEffect(() => {
      if (state.message) {
          setIsEditing(false);
      }
  }, [state.message]);


  if (!isEditing) {
    return (
        <Card className="border-none shadow-none">
            <CardContent className="space-y-4 p-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-1 rounded-md border bg-muted p-3">
                        <p className="text-xs text-muted-foreground">Course</p>
                        <p className="font-medium">{classData.courseName}</p>
                    </div>
                     <div className="space-y-1 rounded-md border bg-muted p-3">
                        <p className="text-xs text-muted-foreground">Class ID</p>
                        <p className="font-medium font-mono">#{classData.classIdNumber}</p>
                    </div>
                     <div className="space-y-1 rounded-md border bg-muted p-3">
                        <p className="text-xs text-muted-foreground">Classroom</p>
                        <p className="font-medium">{classData.classroomNumber}</p>
                    </div>
                     <div className="space-y-1 rounded-md border bg-muted p-3">
                        <p className="text-xs text-muted-foreground">Class Code</p>
                        <p className="font-medium font-mono">{classData.classCode}</p>
                    </div>
                    <div className="space-y-1 rounded-md border bg-muted p-3">
                        <p className="text-xs text-muted-foreground">Start Date</p>
                        <p className="font-medium">{format(parseISO(classData.startDate), 'PPP')}</p>
                    </div>
                     <div className="space-y-1 rounded-md border bg-muted p-3">
                        <p className="text-xs text-muted-foreground">End Date</p>
                        <p className="font-medium">{format(parseISO(classData.endDate), 'PPP')}</p>
                    </div>
                     <div className="space-y-1 rounded-md border bg-muted p-3">
                        <p className="text-xs text-muted-foreground">Instructor</p>
                        <p className="font-medium">{instructor ? `${instructor.name} (${instructor.employeeNumber})` : classData.instructorName}</p>
                    </div>
                     <div className="space-y-1 rounded-md border bg-muted p-3">
                        <p className="text-xs text-muted-foreground">Training Manager</p>
                        <p className="font-medium">{trainingManager ? `${trainingManager.name} (${trainingManager.employeeNumber})` : classData.trainingManagerName}</p>
                    </div>
                </div>

                 {isCompleted && (
                    <Alert variant="destructive" className="mt-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Class Completed</AlertTitle>
                        <AlertDescription>This class has been completed and can no longer be edited.</AlertDescription>
                    </Alert>
                )}
                {state?.message && !state.error && (
                    <Alert variant="default" className="mt-4 bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <AlertTitle>Success</AlertTitle>
                    <AlertDescription>{state.message}</AlertDescription>
                    </Alert>
                )}
            </CardContent>
            <CardFooter className="p-0 pt-4">
                <Button onClick={() => setIsEditing(true)} disabled={isCompleted}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit Details
                </Button>
            </CardFooter>
        </Card>
    );
  }

  return (
    <Card className="border-none shadow-none">
      <form action={formAction}>
        <CardContent className="space-y-6 p-0">
            {state?.error && (
                <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{state.error}</AlertDescription>
                </Alert>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                  <Label>Course Name</Label>
                  <Input defaultValue={classData.courseName} disabled />
              </div>
              <div className="space-y-2">
                  <Label>Class ID</Label>
                  <Input defaultValue={`#${classData.classIdNumber}`} disabled />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="classroomNumber">Classroom Number</Label>
                    <Input 
                        id="classroomNumber" 
                        name="classroomNumber" 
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
                            <Input id="durationWeeks" name="durationWeeks" type="number" min="0" value={durationWeeks} onChange={(e) => setDurationWeeks(parseInt(e.target.value) || 0)} />
                        </div>
                        <div className="flex-1 space-y-1.5">
                            <Label htmlFor="durationDays" className="text-xs text-muted-foreground">Days</Label>
                            <Input id="durationDays" name="durationDays" type="number" min="0" value={durationDays} onChange={(e) => setDurationDays(parseInt(e.target.value) || 0)} />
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
                    <Input id="classCapacity" name="classCapacity" type="number" defaultValue={classData.classCapacity} required min="1" />
                    {state.errors?.classCapacity && <p className="text-sm font-medium text-destructive">{state.errors.classCapacity[0]}</p>}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="instructorId">Instructor</Label>
                     <Select name="instructorId" required defaultValue={classData.instructorId}>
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
                 <Select name="trainingManagerId" required defaultValue={classData.trainingManagerId}>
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
        <CardFooter className="justify-between p-0 pt-4">
            <SubmitButton />
            <Button variant="ghost" type="button" onClick={() => setIsEditing(false)}>Cancel</Button>
        </CardFooter>
      </form>
    </Card>
  )
}

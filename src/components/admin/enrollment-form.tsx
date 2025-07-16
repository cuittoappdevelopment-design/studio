
'use client';

import { useActionState, useEffect, useState, useMemo, startTransition, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, UserPlus, AlertCircle, CheckCircle, PlusCircle, Trash2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { enrollStudentInClasses, getClassesForStudent, type ClassData } from '@/app/admin/dashboard/classes/actions';
import type { EnrollmentState } from '@/app/admin/dashboard/classes/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '../ui/skeleton';
import { Separator } from '../ui/separator';
import { format, parseISO, isAfter, endOfDay } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Enrolling Student...
        </>
      ) : (
        <>
          <UserPlus className="mr-2 h-4 w-4" />
          Enroll in Selected Classes
        </>
      )}
    </Button>
  );
}

const initialState: EnrollmentState = {
  message: null,
  error: null,
};

type EnrollmentFormProps = {
    students: UserData[];
    allAvailableClasses: (ClassData & { enrolledCount: number; price?: number; courseCode?: string | null })[];
};

export default function EnrollmentForm({ students, allAvailableClasses }: EnrollmentFormProps) {
    const [state, formAction] = useActionState(enrollStudentInClasses, initialState);
    const formRef = useRef<HTMLFormElement>(null);
    const { toast } = useToast();

    const [selectedStudentId, setSelectedStudentId] = useState<string>('');
    const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<string>>(new Set());
    const [enrolledClasses, setEnrolledClasses] = useState<ClassData[]>([]);
    const [isLoadingClasses, setIsLoadingClasses] = useState(false);
    const [hasActiveEnrollment, setHasActiveEnrollment] = useState(false);
    
    const [classesToEnroll, setClassesToEnroll] = useState<(ClassData & { price?: number; courseCode?: string | null })[]>([]);
    const [classToAdd, setClassToAdd] = useState<string>('');

    useEffect(() => {
        if (state?.message || state?.error) {
            // Refetch enrolled courses for the student to update the list
            fetchEnrolledCourses(selectedStudentId);
            // Clear selections on successful/failed submission
            setClassesToEnroll([]);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state]);

    const fetchEnrolledCourses = async (studentId: string) => {
        if (!studentId) {
            setEnrolledCourseIds(new Set());
            setEnrolledClasses([]);
            setHasActiveEnrollment(false);
            return;
        }
        setIsLoadingClasses(true);
        const fetchedEnrolledClasses = await getClassesForStudent(studentId);
        setEnrolledClasses(fetchedEnrolledClasses);
        const courseIds = new Set(fetchedEnrolledClasses.map(c => c.courseId));
        setEnrolledCourseIds(courseIds);
        
        const now = new Date();
        const activeEnrollment = fetchedEnrolledClasses.some(cls => !isAfter(now, endOfDay(parseISO(cls.endDate))));
        setHasActiveEnrollment(activeEnrollment);

        setIsLoadingClasses(false);
    };

    const handleStudentChange = (studentId: string) => {
        setSelectedStudentId(studentId);
        setClassesToEnroll([]); // Reset selections when student changes
        startTransition(() => {
            fetchEnrolledCourses(studentId);
        });
    };
    
    const sortedClassesToEnroll = useMemo(() => {
        return [...classesToEnroll].sort((a, b) => 
            parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime()
        );
    }, [classesToEnroll]);

    const availableClassesForDropdown = useMemo(() => {
        if (!selectedStudentId) return [];
        
        const selectedClassIds = new Set(classesToEnroll.map(c => c.id));

        const sorted = [...allAvailableClasses].sort((a,b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
        
        return sorted.filter(cls =>
            cls.price !== undefined && 
             cls.price > 0 &&
            !enrolledCourseIds.has(cls.courseId) && 
            !selectedClassIds.has(cls.id)
        );
    }, [selectedStudentId, allAvailableClasses, enrolledCourseIds, classesToEnroll]);

    const handleAddClass = () => {
        if (!classToAdd) return;
        const newClass = allAvailableClasses.find(c => c.id === classToAdd);
        if (!newClass) return;

        const proposedSequence = [...classesToEnroll, newClass].sort((a, b) => 
            parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime()
        );
        
        // Rule 1: Date Overlap Check
        for (let i = 0; i < proposedSequence.length - 1; i++) {
            const currentClass = proposedSequence[i];
            const nextClass = proposedSequence[i + 1];
            if (!isAfter(parseISO(nextClass.startDate), parseISO(currentClass.endDate))) {
                toast({
                    variant: 'destructive',
                    title: 'Invalid Date Sequence',
                    description: `"${nextClass.courseName}" must start after "${currentClass.courseName}" ends.`,
                });
                return;
            }
        }

        // Rule 2: Grade Progression Check
        const allStudentCourses = [...enrolledClasses, ...classesToEnroll];
        
        // Progression is only enforced if the student already has at least one grade.
        if (allStudentCourses.length > 0) {
            const gradeSequence = ['E', 'D', 'C', 'B', 'A'];
            const allStudentCourseCodes = new Set(allStudentCourses.map(c => c.courseCode?.toUpperCase()).filter(Boolean));
            const newCourseCode = newClass.courseCode?.toUpperCase();

            if (newCourseCode && gradeSequence.includes(newCourseCode)) {
                // Check for duplicate enrollment in the same grade.
                if (allStudentCourseCodes.has(newCourseCode)) {
                    toast({
                        variant: 'destructive',
                        title: 'Already Enrolled',
                        description: `Student is already enrolled in a Grade ${newCourseCode} course.`,
                    });
                    return;
                }

                // If the target course is part of the sequence and is not the first one (Grade E)
                if (targetIndex > 0) { 
                    const requiredPrerequisite = gradeSequence[targetIndex - 1];
                    if (!allStudentCourseCodes.has(requiredPrerequisite)) {
                        toast({
                            variant: 'destructive',
                            title: 'Prerequisite Not Met',
                            description: `Student must complete Grade ${requiredPrerequisite} before enrolling in Grade ${newCourseCode}.`,
                        });
                        return;
                    }
                }
            }
        }
        
        setClassesToEnroll(prev => [...prev, newClass]);
        setClassToAdd('');
    };

    const handleRemoveClass = (classId: string) => {
        setClassesToEnroll(prev => prev.filter(c => c.id !== classId));
    };

    const totalAmount = useMemo(() => {
        return classesToEnroll.reduce((sum, cls) => sum + (cls.price || 0), 0);
    }, [classesToEnroll]);


    return (
        <Card>
            <form action={formAction} ref={formRef}>
                <CardHeader>
                    <CardTitle>Enrollment Details</CardTitle>
                    <CardDescription>First, select a student. Then, add the classes to enroll them in.</CardDescription>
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
                        <Alert>
                            <CheckCircle className="h-4 w-4" />
                            <AlertTitle>Enrollment Status</AlertTitle>
                            <AlertDescription>{state.message}</AlertDescription>
                        </Alert>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="studentId">Select Student</Label>
                        <input type="hidden" name="studentId" value={selectedStudentId} />
                        <Select name="studentId_display" required onValueChange={handleStudentChange}>
                            <SelectTrigger id="studentId">
                                <SelectValue placeholder="Select a student..." />
                            </SelectTrigger>
                            <SelectContent>
                                {students.map((student) => (
                                    <SelectItem key={student.id} value={student.id}>
                                        {student.name} ({student.studentNumber})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {selectedStudentId && (
                        <>
                             {isLoadingClasses ? (
                                <div className="space-y-2">
                                    <Label>Enrollment History</Label>
                                    <Skeleton className="h-24 w-full" />
                                </div>
                            ) : (
                                <>
                                {hasActiveEnrollment && (
                                     <Alert variant="destructive">
                                        <AlertCircle className="h-4 w-4" />
                                        <AlertTitle>Active Enrollment Found</AlertTitle>
                                        <AlertDescription>
                                            This student has active or upcoming classes and cannot be enrolled in new ones until they are completed.
                                        </AlertDescription>
                                    </Alert>
                                )}
                                {enrolledClasses.length > 0 && (
                                    <div className="space-y-2">
                                        <Label>Enrollment History</Label>
                                        <div className="border rounded-md p-4 space-y-3 max-h-48 overflow-y-auto">
                                            {enrolledClasses.map(cls => (
                                                <div key={cls.id} className="text-sm">
                                                    <p className="font-medium">{cls.courseName} <span className="text-muted-foreground">({cls.classCode})</span></p>
                                                    <p className="text-muted-foreground">
                                                        {format(parseISO(cls.startDate), 'dd MMM yyyy')} - {format(parseISO(cls.endDate), 'dd MMM yyyy')}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                </>
                            )}
                            <Separator />
                            <div className="space-y-4">
                                <>
                                    <div className="space-y-2">
                                        <Label>Select Classes to Add</Label>
                                        <div className="flex items-start sm:items-center gap-2 flex-col sm:flex-row">
                                            <Select value={classToAdd} onValueChange={setClassToAdd} disabled={hasActiveEnrollment}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select a class to add..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {availableClassesForDropdown.length > 0 ? availableClassesForDropdown.map(cls => (
                                                        <SelectItem key={cls.id} value={cls.id}>
                                                            #{cls.classIdNumber} - {cls.courseName} ({cls.courseCode}) - {format(parseISO(cls.startDate), 'dd MMM yy')} - {(cls.price || 0).toFixed(2)}
                                                        </SelectItem>
                                                    )) : <div className="p-4 text-sm text-muted-foreground">No available classes with a valid price.</div>}
                                                </SelectContent>
                                            </Select>
                                            <Button type="button" onClick={handleAddClass} disabled={!classToAdd || hasActiveEnrollment} className="w-full sm:w-auto">
                                                <PlusCircle className="mr-2 h-4 w-4" /> Add Class
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Classes to Enroll</Label>
                                        {sortedClassesToEnroll.length > 0 ? (
                                            <div className="border rounded-md divide-y divide-border">
                                                {sortedClassesToEnroll.map(cls => (
                                                    <div key={cls.id} className="flex items-center justify-between p-3">
                                                        <input type="hidden" name="classIds" value={cls.id} />
                                                        <div className="flex items-center gap-x-4 gap-y-1 flex-wrap flex-grow">
                                                            <p className="font-medium whitespace-nowrap">#{cls.classIdNumber} - {cls.courseName}</p>
                                                            <p className="text-sm text-muted-foreground whitespace-nowrap">{cls.classCode}</p>
                                                            <p className="text-sm text-muted-foreground whitespace-nowrap">Price: <span className="font-mono">{(cls.price || 0).toFixed(2)}</span></p>
                                                        </div>
                                                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => handleRemoveClass(cls.id)}>
                                                            <Trash2 className="h-4 w-4 text-destructive" />
                                                            <span className="sr-only">Remove {cls.courseName}</span>
                                                        </Button>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-4 border rounded-md text-sm text-muted-foreground">
                                                No classes selected for enrollment.
                                            </div>
                                        )}
                                    </div>
                                    
                                    {sortedClassesToEnroll.length > 0 && (
                                        <div className="flex justify-end items-center gap-4 border-t pt-4 mt-4">
                                            <span className="font-semibold">Total Amount:</span>
                                            <span className="text-xl font-bold font-mono">{(totalAmount).toFixed(2)}</span>
                                        </div>
                                    )}
                                </>
                            </div>
                        </>
                    )}

                </CardContent>
                {selectedStudentId && sortedClassesToEnroll.length > 0 && (
                    <CardFooter>
                        <SubmitButton disabled={hasActiveEnrollment} />
                    </CardFooter>
                )}
            </form>
        </Card>
    );
}

'use client';

import { useActionState, useEffect, useState, useMemo, startTransition, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, UserPlus, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { enrollStudentInClasses, getClassesForStudent, type ClassData } from '@/app/admin/dashboard/classes/actions';
import type { EnrollmentState } from '@/app/admin/dashboard/classes/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '../ui/checkbox';
import { Skeleton } from '../ui/skeleton';
import { Separator } from '../ui/separator';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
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
    allAvailableClasses: (ClassData & { enrolledCount: number })[];
};

export default function EnrollmentForm({ students, allAvailableClasses }: EnrollmentFormProps) {
    const [state, formAction] = useActionState(enrollStudentInClasses, initialState);
    const formRef = useRef<HTMLFormElement>(null);

    const [selectedStudentId, setSelectedStudentId] = useState<string>('');
    const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<string>>(new Set());
    const [isLoadingClasses, setIsLoadingClasses] = useState(false);
    const [checkedClasses, setCheckedClasses] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (state?.message || state?.error) {
            // Refetch enrolled courses for the student to update the list
            fetchEnrolledCourses(selectedStudentId);
            // Clear selections on successful/failed submission
            setCheckedClasses(new Set());
        }
    }, [state, selectedStudentId]);

    const fetchEnrolledCourses = async (studentId: string) => {
        if (!studentId) {
            setEnrolledCourseIds(new Set());
            return;
        }
        setIsLoadingClasses(true);
        const enrolledClasses = await getClassesForStudent(studentId);
        const courseIds = new Set(enrolledClasses.map(c => c.courseId));
        setEnrolledCourseIds(courseIds);
        setIsLoadingClasses(false);
    };

    const handleStudentChange = (studentId: string) => {
        setSelectedStudentId(studentId);
        setCheckedClasses(new Set()); // Reset checks when student changes
        startTransition(() => {
            fetchEnrolledCourses(studentId);
        });
    };

    const handleCheckboxChange = (classId: string, checked: boolean) => {
        setCheckedClasses(prev => {
            const newSet = new Set(prev);
            if (checked) {
                newSet.add(classId);
            } else {
                newSet.delete(classId);
            }
            return newSet;
        });
    }

    const displayClasses = useMemo(() => {
        if (!selectedStudentId) return [];
        return allAvailableClasses.filter(cls => !enrolledCourseIds.has(cls.courseId));
    }, [selectedStudentId, allAvailableClasses, enrolledCourseIds]);

    return (
        <Card>
            <form action={formAction} ref={formRef}>
                <CardHeader>
                    <CardTitle>Enrollment Details</CardTitle>
                    <CardDescription>First, select a student. Then, choose the classes to enroll them in.</CardDescription>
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
                            <Separator />
                            <div className="space-y-2">
                                <Label>Select Classes</Label>
                                {isLoadingClasses ? (
                                    <div className="space-y-2">
                                        <Skeleton className="h-10 w-full" />
                                        <Skeleton className="h-10 w-full" />
                                    </div>
                                ) : (
                                    displayClasses.length > 0 ? (
                                        <div className="border rounded-md p-4 max-h-96 overflow-y-auto space-y-4">
                                            {displayClasses.map(cls => (
                                                <div key={cls.id} className="flex items-center space-x-3 rounded-md border p-3 hover:bg-accent/50">
                                                    <Checkbox 
                                                        id={`class-${cls.id}`} 
                                                        name="classIds"
                                                        value={cls.id}
                                                        checked={checkedClasses.has(cls.id)}
                                                        onCheckedChange={(checked) => handleCheckboxChange(cls.id, !!checked)}
                                                    />
                                                    <div className="grid gap-1.5 leading-none">
                                                        <label htmlFor={`class-${cls.id}`} className="font-medium cursor-pointer">
                                                            {cls.courseName} <span className="font-mono text-muted-foreground text-sm">({cls.classCode})</span>
                                                        </label>
                                                        <p className="text-sm text-muted-foreground">
                                                            Instructor: {cls.instructorName} | Enrolled: {cls.enrolledCount} / {cls.classCapacity}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground text-center py-4 border rounded-md">This student is already enrolled in all available courses, or no classes are available.</p>
                                    )
                                )}
                            </div>
                        </>
                    )}

                </CardContent>
                {selectedStudentId && (
                    <CardFooter>
                        <SubmitButton />
                    </CardFooter>
                )}
            </form>
        </Card>
    );
}

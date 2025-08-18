
'use client';

import { useActionState, useEffect, useState, useMemo, startTransition, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, UserPlus, AlertCircle, CheckCircle, PlusCircle, Trash2, Pencil, FileBadge, Lock } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { enrollStudentInClasses, getClassesForStudent, type ClassData } from '@/app/admin/dashboard/classes/actions';
import type { EnrollmentState } from '@/app/admin/dashboard/classes/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '../ui/skeleton';
import { Separator } from '../ui/separator';
import { format, parseISO, isAfter } from 'date-fns';
import { type AvailableClass } from '@/app/admin/dashboard/enrollment/page';
import { type PsiraReportPrice } from '@/app/admin/dashboard/psira-prices/actions';
import { Combobox } from '../ui/combobox';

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
    allAvailableClasses: AvailableClass[];
    currentPsiraPrice: PsiraReportPrice | null;
};

export default function EnrollmentForm({ students, allAvailableClasses, currentPsiraPrice }: EnrollmentFormProps) {
    const [state, formAction] = useActionState(enrollStudentInClasses, initialState);
    const formRef = useRef<HTMLFormElement>(null);

    const [selectedStudentId, setSelectedStudentId] = useState<string>('');
    const [selectedStudent, setSelectedStudent] = useState<UserData | null>(null);
    const [enrolledClasses, setEnrolledClasses] = useState<ClassData[]>([]);
    const [isLoadingClasses, setIsLoadingClasses] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);
    
    const [classesToEnroll, setClassesToEnroll] = useState<AvailableClass[]>([]);
    const [classToAdd, setClassToAdd] = useState<string>('');

    const fetchEnrolledCourses = async (studentId: string) => {
        if (!studentId) {
            setEnrolledClasses([]);
            return;
        }
        setIsLoadingClasses(true);
        const fetchedEnrolledClasses = await getClassesForStudent(studentId);
        setEnrolledClasses(fetchedEnrolledClasses);
        setIsLoadingClasses(false);
    };

    useEffect(() => {
        if (state?.message && !state.error) {
            fetchEnrolledCourses(selectedStudentId);
            setClassesToEnroll([]);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state?.message, state?.error]);
    
    const handleStudentChange = (studentId: string) => {
        setValidationError(null);
        setSelectedStudentId(studentId);
        setClassesToEnroll([]);

        const student = students.find(s => s.id === studentId);
        if (student) {
            setSelectedStudent(student);
            // Validation check
            if (!student.identityNumber || !student.address || !student.cellNumber) {
                setValidationError(`Student "${student.name}" has incomplete details. Please update their identity number, address, and cell number before enrolling.`);
            }
        } else {
            setSelectedStudent(null);
        }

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

        const gradeSequence = ['E', 'D', 'C', 'B', 'A', 'AR'];
        const combinedEnrollments = [...enrolledClasses, ...classesToEnroll];
        
        if (combinedEnrollments.length === 0) {
            return allAvailableClasses.filter(cls => {
                const isAlreadySelected = combinedEnrollments.some(c => c.id === cls.id);
                return !isAlreadySelected && cls.price !== undefined && cls.price > 0 && cls.enrolledCount < cls.classCapacity;
            });
        }
        
        let latestEndDate = new Date(0);
        let highestGradeIndex = -1;

        combinedEnrollments.forEach(cls => {
            const endDate = parseISO(cls.endDate);
            if (isAfter(endDate, latestEndDate)) {
                latestEndDate = endDate;
            }
            // Safely get the grade code, ignoring classes without one (old data)
            const gradeCode = cls.courseCode?.toUpperCase();
            if (gradeCode) {
                const gradeIndex = gradeSequence.indexOf(gradeCode);
                if (gradeIndex > highestGradeIndex) {
                    highestGradeIndex = gradeIndex;
                }
            }
        });
        
        const nextGradeCode = highestGradeIndex !== -1 && highestGradeIndex < gradeSequence.length -1 ? gradeSequence[highestGradeIndex + 1] : null;
        
        return allAvailableClasses.filter(cls => {
            const isAlreadySelected = combinedEnrollments.some(c => c.id === cls.id);
            if (isAlreadySelected) return false;

            const hasPriceAndCapacity = cls.price !== undefined && cls.price > 0 && cls.enrolledCount < cls.classCapacity;
            if (!hasPriceAndCapacity) return false;
            
            const startsAfter = isAfter(parseISO(cls.startDate), latestEndDate);
            
            if (nextGradeCode) {
                const currentGradeCode = cls.courseCode?.toUpperCase();
                const isNextSequentialGrade = currentGradeCode === nextGradeCode;
                return startsAfter && isNextSequentialGrade;
            }

            if (highestGradeIndex === -1) {
                return startsAfter;
            }
            
            return false;
        });

    }, [selectedStudentId, allAvailableClasses, enrolledClasses, classesToEnroll]);
    
    const handleAddClass = () => {
        if (!classToAdd) return;
        const newClass = allAvailableClasses.find(c => c.id === classToAdd);
        if (newClass && !classesToEnroll.some(c => c.id === newClass.id)) {
            setClassesToEnroll(prev => [...prev, newClass]);
        }
        setClassToAdd('');
    };

    const handleRemoveClass = (classId: string) => {
        setClassesToEnroll(prev => prev.filter(c => c.id !== classId));
    };

    const totalAmount = useMemo(() => {
        return classesToEnroll.reduce((sum, cls) => {
             const classPrice = cls.price || 0;
             const psiraPrice = currentPsiraPrice?.price || 0;
             return sum + classPrice + psiraPrice;
        }, 0);
    }, [classesToEnroll, currentPsiraPrice]);

    const studentOptions = students.map(student => ({
        value: student.id,
        label: `${student.name} (${student.studentNumber})`,
    }));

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
                    {state?.message && !state.error && (
                        <Alert>
                            <CheckCircle className="h-4 w-4" />
                            <AlertTitle>Enrollment Status</AlertTitle>
                            <AlertDescription>{state.message}</AlertDescription>
                        </Alert>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="studentId">Select Student</Label>
                        <input type="hidden" name="studentId" value={selectedStudentId} />
                         <Combobox
                            options={studentOptions}
                            value={selectedStudentId}
                            onSelect={handleStudentChange}
                            placeholder="Select a student..."
                            searchPlaceholder="Search students..."
                        />
                    </div>

                    {validationError && (
                         <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Incomplete Student Profile</AlertTitle>
                            <AlertDescription>
                                {validationError}
                                <Button asChild variant="secondary" size="sm" className="mt-2">
                                    <Link href={`/admin/dashboard/students/${selectedStudentId}/edit`}>
                                        <Pencil className="mr-2 h-4 w-4" />
                                        Update Details
                                    </Link>
                                </Button>
                            </AlertDescription>
                        </Alert>
                    )}

                    {selectedStudentId && !validationError && (
                        <div className="space-y-4">
                             {isLoadingClasses ? (
                                <div className="space-y-2">
                                    <Label>Enrollment History</Label>
                                    <Skeleton className="h-24 w-full" />
                                </div>
                            ) : (
                                enrolledClasses.length > 0 && (
                                    <div className="space-y-2">
                                        <Label>Enrollment History</Label>
                                        <div className="border rounded-md p-4 space-y-3 max-h-48 overflow-y-auto">
                                            {enrolledClasses.sort((a,b) => parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime()).map(cls => (
                                                <div key={cls.id} className="text-sm">
                                                    <p className="font-medium">{cls.courseName} <span className="text-muted-foreground">({cls.classCode})</span></p>
                                                    <p className="text-muted-foreground">
                                                        {format(parseISO(cls.startDate), 'dd MMM yyyy')} - {format(parseISO(cls.endDate), 'dd MMM yyyy')}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )
                            )}

                            {currentPsiraPrice && (
                                <Alert>
                                    <FileBadge className="h-4 w-4" />
                                    <AlertTitle>PSIRA Course Report Fee</AlertTitle>
                                    <AlertDescription>
                                        A mandatory fee of R{currentPsiraPrice.price.toFixed(2)} will be added for each course enrollment.
                                    </AlertDescription>
                                </Alert>
                            )}

                            <Separator />
                            
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Select Classes to Add</Label>
                                    <div className="flex items-start sm:items-center gap-2 flex-col sm:flex-row">
                                        <Select value={classToAdd} onValueChange={setClassToAdd}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select an available class..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {availableClassesForDropdown.length > 0 ? availableClassesForDropdown.map(cls => (
                                                    <SelectItem key={cls.id} value={cls.id} disabled={cls.isEnrollmentLocked}>
                                                        <div className="flex items-center gap-2">
                                                            {cls.isEnrollmentLocked && <Lock className="h-4 w-4 text-muted-foreground" />}
                                                            <span>
                                                                #{cls.classIdNumber} - {cls.courseName} ({cls.courseCode}) - {format(parseISO(cls.startDate), 'dd MMM yy')}
                                                                {cls.price && ` (R${cls.price.toFixed(2)})`}
                                                            </span>
                                                        </div>
                                                    </SelectItem>
                                                )) : <div className="p-4 text-sm text-muted-foreground">No eligible classes available.</div>}
                                            </SelectContent>
                                        </Select>
                                        <Button type="button" onClick={handleAddClass} disabled={!classToAdd} className="w-full sm:w-auto">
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
                                                    <div className="flex items-start gap-x-4 gap-y-1 flex-wrap flex-grow">
                                                        <p className="font-medium whitespace-nowrap">#{cls.classIdNumber} - {cls.courseName}</p>
                                                        <p className="text-sm text-muted-foreground whitespace-nowrap">{cls.classCode}</p>
                                                        <div className="text-sm text-muted-foreground">
                                                            Price: <span className="font-mono">{(cls.price || 0).toFixed(2)}</span>
                                                            {currentPsiraPrice && ` + PSIRA: ${(currentPsiraPrice.price || 0).toFixed(2)}`}
                                                        </div>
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
                                        <span className="font-semibold">Total Amount Due:</span>
                                        <span className="text-xl font-bold font-mono">{(totalAmount).toFixed(2)}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                </CardContent>
                {selectedStudentId && sortedClassesToEnroll.length > 0 && (
                    <CardFooter>
                        <SubmitButton disabled={!!validationError} />
                    </CardFooter>
                )}
            </form>
        </Card>
    );
}

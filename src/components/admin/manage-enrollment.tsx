
'use client';

import { useActionState, useEffect, useRef, useState, useMemo, startTransition } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, UserPlus, AlertCircle, CheckCircle, Trash2, X, FileBadge, Pencil, Lock, Unlock } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { enrollStudent, unenrollStudent, getClassesForStudent, type ClassActionState, type ClassData, type EnrolledStudent, setEnrollmentLock } from '@/app/admin/dashboard/classes/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '../ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from '@/lib/utils';
import type { PsiraReportPrice } from '@/app/admin/dashboard/psira-prices/actions';
import Link from 'next/link';
import { Skeleton } from '../ui/skeleton';
import { format, parseISO, isAfter, addDays, differenceInSeconds } from 'date-fns';
import { Combobox } from '../ui/combobox';

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending || disabled} className="w-full">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Enrolling...
        </>
      ) : (
        <>
          <UserPlus className="mr-2 h-4 w-4" />
          Enroll Student
        </>
      )}
    </Button>
  );
}

function EnrolledStudentList({ classId, students, isCompleted, isLocked, onUnenrollSuccess }: { classId: string, students: EnrolledStudent[], isCompleted: boolean, isLocked: boolean, onUnenrollSuccess: () => void }) {
    const { toast } = useToast();

    const handleUnenroll = async (studentId: string, studentName: string) => {
        const result = await unenrollStudent(classId, studentId);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        } else {
            toast({ title: 'Success', description: `Unenrolled ${studentName}.` });
            onUnenrollSuccess();
        }
    }

    if (students.length === 0) {
        return <p className="text-sm text-center text-muted-foreground py-4">No students enrolled yet.</p>
    }

    return (
        <ul className="space-y-3">
            {students.map(student => (
                <li key={student.studentId} className="flex justify-between items-center border-b pb-3 last:border-b-0 gap-2">
                    <div>
                        <p className="font-medium">
                            {student.studentName}
                            <span className="text-sm text-muted-foreground"> ({student.studentNumber})</span>
                        </p>
                    </div>
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="outline" size="icon" disabled={isCompleted || isLocked}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Unenroll student</span>
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This will unenroll "{student.studentName}" from this class and remove any associated payment allocations. This action cannot be undone.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={() => handleUnenroll(student.studentId, student.studentName)}
                                    className={cn(buttonVariants({ variant: "destructive" }))}
                                >
                                    Yes, unenroll
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </li>
            ))}
        </ul>
    );
}

function EnrollmentForm({
    classData,
    availableStudents,
    onSuccess,
    currentPsiraPrice,
}: {
    classData: ClassData;
    availableStudents: UserData[];
    onSuccess: () => void;
    currentPsiraPrice: PsiraReportPrice | null;
}) {
    const formRef = useRef<HTMLFormElement>(null);
    const enrollStudentAction = enrollStudent.bind(null, classData.id);
    const [state, formAction] = useActionState(enrollStudentAction, { message: null, error: null });
    const [selectedStudentId, setSelectedStudentId] = useState('');
    const [validationError, setValidationError] = useState<string | null>(null);
    const [enrollmentHistory, setEnrollmentHistory] = useState<ClassData[]>([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    useEffect(() => {
        if (state.message) {
            formRef.current?.reset();
            onSuccess();
        }
    }, [state.message, onSuccess]);

    const handleStudentChange = (studentId: string) => {
        setValidationError(null);
        setSelectedStudentId(studentId);
        setEnrollmentHistory([]);
        
        const student = availableStudents.find(s => s.id === studentId);
        if (student) {
            if (!student.identityNumber || !student.address || !student.cellNumber) {
                setValidationError(`Student "${student.name}" has incomplete details. Please update their identity number, address, and cell number before enrolling.`);
            }

            setIsLoadingHistory(true);
            startTransition(() => {
                getClassesForStudent(studentId).then(history => {
                    setEnrollmentHistory(history);
                    setIsLoadingHistory(false);
                });
            });
        }
    };

    const studentOptions = availableStudents.map(student => ({
        value: student.id,
        label: `${student.name} (${student.studentNumber})`,
    }));

    const isFull = (classData.enrolledStudents?.length || 0) >= classData.classCapacity;

    return (
        <form ref={formRef} action={formAction} className="space-y-4">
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

            {currentPsiraPrice && (
                <Alert>
                    <FileBadge className="h-4 w-4" />
                    <AlertTitle>PSIRA Course Report Fee</AlertTitle>
                    <AlertDescription>
                        Please note: A mandatory fee of R{currentPsiraPrice.price.toFixed(2)} will apply to this enrollment. This will be automatically debited from the student's credit balance if available.
                    </AlertDescription>
                </Alert>
            )}

            <div className="space-y-2">
                <Label htmlFor="studentId">Student</Label>
                <input type="hidden" name="studentId" value={selectedStudentId} />
                <Combobox
                    options={studentOptions}
                    value={selectedStudentId}
                    onSelect={handleStudentChange}
                    placeholder={isFull ? 'Class is full' : 'Select a student...'}
                    searchPlaceholder="Search students..."
                />
            </div>
            
            {isLoadingHistory && (
                 <div className="space-y-2 pt-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-20 w-full" />
                </div>
            )}
            
            {!isLoadingHistory && enrollmentHistory.length > 0 && (
                <div className="space-y-2 pt-2">
                    <Label>Enrollment History</Label>
                    <div className="border rounded-md p-3 space-y-2 max-h-40 overflow-y-auto">
                        {enrollmentHistory.sort((a,b) => parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime()).map(cls => (
                            <div key={cls.id} className="text-sm">
                                <p className="font-medium">{cls.courseName}</p>
                                <p className="text-muted-foreground">
                                    {format(parseISO(cls.startDate), 'dd MMM yyyy')} - {format(parseISO(cls.endDate), 'dd MMM yyyy')}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <SubmitButton disabled={!!validationError || !selectedStudentId} />
        </form>
    )
}

export default function ManageEnrollment({ classData, allStudents, isCompleted, currentPsiraPrice }: { classData: ClassData, allStudents: UserData[], isCompleted: boolean, currentPsiraPrice: PsiraReportPrice | null }) {
    const [isFormVisible, setIsFormVisible] = useState(false);
    const { toast } = useToast();
    const router = useRouter();
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const sessionKey = `enrollmentLock_${classData.id}`;
    
    const isAutoLocked = useMemo(() => {
        return !isCompleted && isAfter(new Date(), addDays(parseISO(classData.startDate), 2));
    }, [isCompleted, classData.startDate]);

    const [isLocked, setIsLocked] = useState(classData.isEnrollmentLocked || isAutoLocked);
    const [isSubmittingLock, setIsSubmittingLock] = useState(false);
    const [isTemporarilyUnlocked, setIsTemporarilyUnlocked] = useState(false);
    
    const relockClass = async () => {
        const result = await setEnrollmentLock(classData.id, true);
        if (result.success) {
            setIsLocked(true);
            setIsTemporarilyUnlocked(false);
            sessionStorage.removeItem(sessionKey);
            if (timerRef.current) {
                 clearTimeout(timerRef.current);
                 timerRef.current = null;
            }
            toast({ title: 'Auto-Lock Activated', description: 'Enrollment has been automatically locked again.' });
        }
    };
    
    useEffect(() => {
        if (classData.isEnrollmentLocked && sessionStorage.getItem(sessionKey)) {
             sessionStorage.removeItem(sessionKey);
        }

        const unlockTimeStr = sessionStorage.getItem(sessionKey);
        if (unlockTimeStr) {
            const unlockTime = parseInt(unlockTimeStr, 10);
            const elapsed = differenceInSeconds(new Date(), new Date(unlockTime));
            const remainingTime = 60 - elapsed;

            if (remainingTime > 0) {
                setIsTemporarilyUnlocked(true);
                setIsLocked(false);
                timerRef.current = setTimeout(relockClass, remainingTime * 1000);
            } else {
                relockClass();
            }
        }
        
        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sessionKey, classData.isEnrollmentLocked]);


    const handleLockToggle = async () => {
        setIsSubmittingLock(true);
        const newLockState = !isLocked;

        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }

        const result = await setEnrollmentLock(classData.id, newLockState);
        
        if (result.success) {
            setIsLocked(newLockState);
            const lockStatusText = newLockState ? 'Locked' : 'Unlocked';
            toast({ title: `Enrollment ${lockStatusText}`, description: `Enrollment for this class is now ${newLockState ? 'closed' : 'open'}.` });
            
            if (!newLockState) {
                setIsTemporarilyUnlocked(true);
                sessionStorage.setItem(sessionKey, Date.now().toString());
                timerRef.current = setTimeout(relockClass, 60000); // 1 minute
            } else {
                setIsTemporarilyUnlocked(false);
                sessionStorage.removeItem(sessionKey);
            }
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
        setIsSubmittingLock(false);
    };

    const availableStudents = useMemo(() => {
        const enrolledIds = new Set((classData.enrolledStudents || []).map(s => s.studentId));
        return allStudents.filter(student => !enrolledIds.has(student.id));
    }, [allStudents, classData.enrolledStudents]);

    const isFull = (classData.enrolledStudents?.length || 0) >= classData.classCapacity;

    const handleActionSuccess = () => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        setIsFormVisible(false);
        relockClass();
        router.refresh();
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>Student Enrollment</CardTitle>
                        <CardDescription>
                            Enrolled: {classData.enrolledStudents?.length || 0} / {classData.classCapacity}
                        </CardDescription>
                    </div>
                    {!isCompleted && (
                        <Button variant="outline" onClick={handleLockToggle} disabled={isSubmittingLock}>
                            {isSubmittingLock ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : isLocked ? <Unlock className="mr-2 h-4 w-4" /> : <Lock className="mr-2 h-4 w-4" />}
                            {isLocked ? 'Unlock Enrollment' : 'Lock Enrollment'}
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                <EnrolledStudentList classId={classData.id} students={classData.enrolledStudents || []} isCompleted={isCompleted} isLocked={isLocked} onUnenrollSuccess={handleActionSuccess} />
            </CardContent>

            <Separator />
            
            <CardFooter className="pt-6 flex-col items-start gap-4">
                {isFormVisible ? (
                    <div className="w-full space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="font-medium">Enroll New Student</h3>
                            <Button variant="ghost" size="sm" onClick={() => setIsFormVisible(false)}>
                                <X className="mr-1 h-4 w-4" />
                                Cancel
                            </Button>
                        </div>
                        <EnrollmentForm
                            classData={classData}
                            availableStudents={availableStudents}
                            onSuccess={handleActionSuccess}
                            currentPsiraPrice={currentPsiraPrice}
                        />
                    </div>
                ) : (
                    <div className="w-full">
                        <Button onClick={() => setIsFormVisible(true)} disabled={isFull || isCompleted || isLocked} className="w-full">
                            <UserPlus className="mr-2 h-4 w-4" />
                            Enroll New Student
                        </Button>
                        {isFull && !isCompleted && <p className="text-sm font-medium text-destructive text-center mt-2">Class is full.</p>}
                        {isCompleted && <p className="text-sm font-medium text-destructive text-center mt-2">Enrollment is closed for completed classes.</p>}
                        {isLocked && !isCompleted && <p className="text-sm font-medium text-destructive text-center mt-2">Enrollment is locked. Click "Unlock Enrollment" to make changes.</p>}
                    </div>
                )}
                 {isTemporarilyUnlocked && (
                    <Alert variant="default" className="w-full bg-blue-50 border-blue-200 text-blue-800">
                        <Unlock className="h-4 w-4 !text-blue-600" />
                        <AlertTitle>Enrollment Temporarily Unlocked</AlertTitle>
                        <AlertDescription>
                            This class will automatically re-lock in 1 minute.
                        </AlertDescription>
                    </Alert>
                )}
            </CardFooter>
        </Card>
    )
}

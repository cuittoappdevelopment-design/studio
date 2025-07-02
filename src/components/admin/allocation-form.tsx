
'use client';

import { useActionState, useEffect, useState, useMemo } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, AlertCircle, CheckCircle, Wallet, PlusCircle, Trash2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { format, parseISO } from 'date-fns';
import { allocatePayment, type AllocationState, type Payment } from '@/app/admin/dashboard/finance/actions';
import { type CourseWithPrice } from '@/app/admin/dashboard/prices/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

function SubmitButton({ isEditing }: { isEditing: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          {isEditing ? 'Updating...' : 'Allocating...'}
        </>
      ) : (
        <>
          <Wallet className="mr-2 h-4 w-4" />
          {isEditing ? 'Update Allocation' : 'Allocate Payment'}
        </>
      )}
    </Button>
  );
}

const initialState: AllocationState = {
  message: null,
  error: null,
  errors: {},
};

export default function AllocationForm({ payment, courses, paidCourseIds = [] }: { payment: Payment, courses: CourseWithPrice[], paidCourseIds: string[] }) {
    const router = useRouter();
    const allocatePaymentAction = allocatePayment.bind(null, payment.id);
    const [state, formAction] = useActionState(allocatePaymentAction, initialState);
    
    const isEditing = payment.allocated;

    const [selectedCourses, setSelectedCourses] = useState<CourseWithPrice[]>(() => {
        if (!payment.courses || payment.courses.length === 0) {
            return [];
        }
        const initialCourses = payment.courses.map(allocatedCourse => {
            const fullCourse = courses.find(c => c.id === allocatedCourse.courseId);
            return {
                ...(fullCourse || {}), // handle case where course might not exist anymore
                id: allocatedCourse.courseId,
                name: allocatedCourse.courseName,
                price: allocatedCourse.allocatedAmount,
            } as CourseWithPrice;
        }).filter(c => c && c.id);
        return initialCourses;
    });
    
    const [courseToAdd, setCourseToAdd] = useState<string>('');
    
    const paidCourseIdsSet = useMemo(() => new Set(paidCourseIds), [paidCourseIds]);
    
    const alreadyPaidCourses = useMemo(() => {
        return courses.filter(c => paidCourseIdsSet.has(c.id));
    }, [courses, paidCourseIdsSet]);


    useEffect(() => {
        if (state.message) {
            router.push('/admin/dashboard/finance');
        }
    }, [state.message, router]);
    
    const handleAddCourse = () => {
        if (!courseToAdd) return;
        const course = courses.find(c => c.id === courseToAdd);
        if (course && !selectedCourses.some(sc => sc.id === course.id)) {
            setSelectedCourses(prev => [...prev, course]);
            setCourseToAdd('');
        }
    };

    const handleRemoveCourse = (courseId: string) => {
        setSelectedCourses(prev => prev.filter(c => c.id !== courseId));
    };

    const availableCourses = courses.filter(
        c => c.price !== undefined && 
             !selectedCourses.some(sc => sc.id === c.id) &&
             !paidCourseIdsSet.has(c.id)
    );

    const totalAllocated = selectedCourses.reduce((sum, course) => sum + (course.price || 0), 0);
    const remainingBalance = payment.amount - totalAllocated;

    return (
        <Card>
            <form action={formAction}>
                <CardHeader>
                    <CardTitle>{isEditing ? 'Edit Allocation' : 'Allocate Payment'}</CardTitle>
                    <CardDescription>{isEditing ? 'Modify the courses this payment is allocated to.' : 'Allocate this payment to one or more courses.'}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {state?.error && (
                        <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{state.error}</AlertDescription>
                        </Alert>
                    )}
                    
                    <div className="rounded-lg border bg-muted p-4 space-y-4">
                        <h3 className="font-semibold">Payment Details</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">Student</p>
                                <p className="font-medium">{payment.studentName}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">Amount</p>
                                <p className="font-medium font-mono">{payment.amount.toFixed(2)}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">Payment Date</p>
                                <p className="font-medium">{format(parseISO(payment.paymentDate), 'PPP')}</p>
                            </div>
                             <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">Method</p>
                                <p className="font-medium">{payment.paymentMethod}</p>
                            </div>
                        </div>
                    </div>

                    {alreadyPaidCourses.length > 0 && (
                        <div className="space-y-3">
                            <h3 className="text-sm font-medium text-muted-foreground">This student has already paid for:</h3>
                            <div className="flex flex-wrap gap-2">
                                {alreadyPaidCourses.map(course => (
                                    <Badge key={course.id} variant="secondary">{course.name}</Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    <Separator />
                    
                    <div className="space-y-4">
                        <Label>Select Courses to Allocate</Label>
                        <div className="flex items-start sm:items-center gap-2 flex-col sm:flex-row">
                            <Select value={courseToAdd} onValueChange={setCourseToAdd}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a course with a price..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableCourses.length > 0 ? availableCourses.map(course => (
                                        <SelectItem key={course.id} value={course.id}>
                                            {course.name} ({course.price?.toFixed(2)})
                                        </SelectItem>
                                    )) : <div className="p-4 text-sm text-muted-foreground">No more available courses with prices.</div>}
                                </SelectContent>
                            </Select>
                            <Button type="button" onClick={handleAddCourse} disabled={!courseToAdd} className="w-full sm:w-auto">
                                <PlusCircle className="mr-2 h-4 w-4" /> Add Course
                            </Button>
                        </div>
                    </div>

                    {selectedCourses.map(course => (
                        <input key={course.id} type="hidden" name="courseIds" value={course.id} />
                    ))}

                    <div className="mt-4 space-y-2">
                        <h4 className="font-medium">Courses to Allocate</h4>
                        {selectedCourses.length > 0 ? (
                            <div className="border rounded-md p-2 space-y-2">
                                {selectedCourses.map(course => (
                                    <div key={course.id} className="flex items-center justify-between p-1">
                                        <span>{course.name}</span>
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono">{course.price?.toFixed(2)}</span>
                                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleRemoveCourse(course.id)}>
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-4 border rounded-md">No courses added for allocation yet.</p>
                        )}
                    </div>
                    
                    <div className="mt-6 space-y-2 border-t pt-4">
                        <div className="flex justify-between font-medium text-muted-foreground">
                            <span>Payment Amount:</span>
                            <span className="font-mono">{payment.amount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between font-medium text-muted-foreground">
                            <span>Total Allocated:</span>
                            <span className="font-mono">{totalAllocated.toFixed(2)}</span>
                        </div>
                         <Separator />
                        <div className={`flex justify-between font-bold text-lg ${remainingBalance < 0 ? 'text-destructive' : ''}`}>
                            <span>Remaining Balance:</span>
                            <span className="font-mono">{remainingBalance.toFixed(2)}</span>
                        </div>
                         {remainingBalance < 0 && (
                            <Alert variant="destructive" className="mt-2">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Over-allocated</AlertTitle>
                                <AlertDescription>
                                    The total price of selected courses exceeds the payment amount.
                                </AlertDescription>
                            </Alert>
                         )}
                    </div>

                </CardContent>
                <CardFooter>
                    <SubmitButton isEditing={isEditing} />
                </CardFooter>
            </form>
        </Card>
    );
}

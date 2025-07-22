
'use client';

import { useActionState, useEffect, useState, useMemo } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, AlertCircle, Wallet, PlusCircle, Trash2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { format, parseISO } from 'date-fns';
import { allocatePayment, type AllocationState, type Payment } from '@/app/admin/dashboard/finance/actions';
import { type CourseWithPrice } from '@/app/admin/dashboard/prices/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { type Course } from '@/app/admin/dashboard/courses/actions';


function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Allocating...
        </>
      ) : (
        <>
          <Wallet className="mr-2 h-4 w-4" />
          Allocate Payment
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

export default function AllocationForm({ 
    payment, 
    courses, 
    paidCourseIds = [], 
    courseBalances = {} 
}: { 
    payment: Payment, 
    courses: (Course & { price?: number })[], 
    paidCourseIds: string[],
    courseBalances?: Record<string, number> 
}) {
    const router = useRouter();
    const allocatePaymentAction = allocatePayment.bind(null, payment.id);
    const [state, formAction] = useActionState(allocatePaymentAction, initialState);
    
    const [selectedCourses, setSelectedCourses] = useState<(Course & { price?: number })[]>([]);
    const [courseToAdd, setCourseToAdd] = useState<string>('');
    const [includePsira, setIncludePsira] = useState<Record<string, boolean>>({});
    
    const paidCourseIdsSet = useMemo(() => new Set(paidCourseIds), [paidCourseIds]);
    
    const alreadyPaidCourses = useMemo(() => {
        return courses.filter(c => paidCourseIdsSet.has(c.id));
    }, [courses, paidCourseIdsSet]);

    const { breakdown: allocationBreakdown, totalAllocated, paymentBalance } = useMemo(() => {
        let remainingPayment = payment.amount;
        const breakdown = selectedCourses.map(course => {
            const coursePrice = course.price || 0;
            const psiraPrice = includePsira[course.id] ? (course.psiraPrice || 0) : 0;
            const totalCourseCost = coursePrice + psiraPrice;
            
            // Get outstanding balance for the course fee only
            const outstandingBalance = courseBalances[course.id] ?? coursePrice;
            const totalOwedForThisAllocation = outstandingBalance + psiraPrice;
            
            const allocatedNow = Math.min(totalOwedForThisAllocation, remainingPayment);
            const newCourseBalance = totalOwedForThisAllocation - allocatedNow;
            remainingPayment -= allocatedNow;

            return {
                ...course,
                allocatedNow,
                courseBalance: newCourseBalance,
                outstandingBalanceBefore: totalOwedForThisAllocation,
                price: coursePrice,
                psiraPrice: psiraPrice,
                isPsiraIncluded: includePsira[course.id] || false,
            };
        });

        const totalAllocated = breakdown.reduce((sum, item) => sum + item.allocatedNow, 0);
        const paymentBalance = payment.amount - totalAllocated;

        return { breakdown, totalAllocated, paymentBalance };
    }, [selectedCourses, payment.amount, courseBalances, includePsira]);

    const totalCoursePrice = allocationBreakdown.reduce((sum, item) => sum + item.outstandingBalanceBefore, 0);
    const isOverAllocationAttempt = totalCoursePrice > payment.amount;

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
            setIncludePsira(prev => ({...prev, [course.id]: false}));
            setCourseToAdd('');
        }
    };

    const handleRemoveCourse = (courseId: string) => {
        setSelectedCourses(prev => prev.filter(c => c.id !== courseId));
        setIncludePsira(prev => {
            const newPsira = {...prev};
            delete newPsira[courseId];
            return newPsira;
        })
    };
    
    const handlePsiraToggle = (courseId: string, checked: boolean) => {
        setIncludePsira(prev => ({...prev, [courseId]: checked}));
    };

    const availableCourses = courses.filter(
        c => c.price !== undefined && 
             !selectedCourses.some(sc => sc.id === c.id) &&
             !paidCourseIdsSet.has(c.id)
    );

    return (
        <Card>
            <form action={formAction}>
                <CardHeader>
                    <CardTitle>Allocate Payment</CardTitle>
                    <CardDescription>Allocate this payment to one or more courses.</CardDescription>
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
                            <h3 className="text-sm font-medium text-muted-foreground">This student has already fully paid for:</h3>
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
                                            {course.name} (Price: {course.price?.toFixed(2)}{course.psiraPrice ? `, PSIRA: ${course.psiraPrice.toFixed(2)}` : ''})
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
                        <input key={course.id} type="hidden" name={`courseIds[]`} value={course.id} />
                    ))}
                    {Object.entries(includePsira).map(([courseId, isIncluded]) => (
                        isIncluded && <input key={courseId} type="hidden" name={`includePsira_${courseId}`} value="true" />
                    ))}


                    <div className="mt-4 space-y-2">
                        <h4 className="font-medium">Courses to Allocate</h4>
                        {allocationBreakdown.length > 0 ? (
                            <div className="border rounded-md p-2 space-y-2">
                                {allocationBreakdown.map(course => (
                                    <div key={course.id} className="flex items-center justify-between p-1">
                                        <div>
                                            <p className="font-medium">{course.name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                Price: {(course.price || 0).toFixed(2)} {course.psiraPrice ? `+ PSIRA: ${course.psiraPrice.toFixed(2)}` : ''} / Owed: {course.outstandingBalanceBefore.toFixed(2)} / Allocated: {course.allocatedNow.toFixed(2)} / <span className={cn(course.courseBalance <= 0.001 && 'text-green-600 font-semibold')}>Balance: {course.courseBalance.toFixed(2)}</span>
                                            </p>
                                             {course.psiraPrice && (
                                                <div className="flex items-center space-x-2 mt-1.5">
                                                    <Checkbox
                                                        id={`psira-${course.id}`}
                                                        checked={includePsira[course.id]}
                                                        onCheckedChange={(checked) => handlePsiraToggle(course.id, !!checked)}
                                                    />
                                                    <Label htmlFor={`psira-${course.id}`} className="text-xs font-normal">
                                                        Include PSIRA Fee ({course.psiraPrice.toFixed(2)})
                                                    </Label>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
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

                    {isOverAllocationAttempt && (
                        <Alert variant="default" className="mt-2 bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-950 dark:border-yellow-800 dark:text-yellow-200 [&>svg]:text-yellow-600">
                           <AlertCircle className="h-4 w-4" />
                           <AlertTitle>Partial Allocation Warning</AlertTitle>
                           <AlertDescription>
                               The total course price exceeds the payment amount. Payment will be allocated sequentially. The last course may be partially paid.
                           </AlertDescription>
                       </Alert>
                    )}
                    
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
                        <div className="flex justify-between font-bold text-lg">
                            <span>Payment Balance:</span>
                            <span className="font-mono">{paymentBalance.toFixed(2)}</span>
                        </div>
                    </div>

                </CardContent>
                <CardFooter>
                    <SubmitButton />
                </CardFooter>
            </form>
        </Card>
    );
}

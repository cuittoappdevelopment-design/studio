'use client';

import { useActionState, useEffect } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, AlertCircle, CheckCircle, Wallet } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { format, parseISO } from 'date-fns';
import { allocatePayment, type AllocationState, type Payment } from '@/app/admin/dashboard/finance/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';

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

export default function AllocationForm({ payment, courses }: { payment: Payment, courses: Course[] }) {
    const router = useRouter();
    const allocatePaymentAction = allocatePayment.bind(null, payment.id);
    const [state, formAction] = useActionState(allocatePaymentAction, initialState);

    useEffect(() => {
        if (state.message) {
            router.push('/admin/dashboard/finance');
        }
    }, [state.message, router]);
    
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
                                <p className="font-medium font-mono">${payment.amount.toFixed(2)}</p>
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

                    <Separator />
                    
                    <div className="space-y-2">
                        <Label>Select Courses</Label>
                        <Card className="p-4 max-h-60 overflow-y-auto">
                            <div className="space-y-3">
                                {courses.map(course => (
                                    <div key={course.id} className="flex items-center space-x-3">
                                        <Checkbox 
                                            id={`course-${course.id}`} 
                                            name="courseIds" 
                                            value={course.id} 
                                        />
                                        <Label 
                                            htmlFor={`course-${course.id}`} 
                                            className="font-normal cursor-pointer"
                                        >
                                            {course.name}
                                            {course.courseCode && <span className="text-muted-foreground ml-2">({course.courseCode})</span>}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </Card>
                        {state?.errors?.courseIds && <p className="text-sm font-medium text-destructive">{state.errors.courseIds[0]}</p>}
                    </div>

                </CardContent>
                <CardFooter>
                    <SubmitButton />
                </CardFooter>
            </form>
        </Card>
    );
}

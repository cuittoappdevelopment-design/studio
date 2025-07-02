'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, DollarSign, AlertCircle, CheckCircle, Calendar as CalendarIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addPayment, type PaymentActionState } from '@/app/admin/dashboard/finance/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Textarea } from '../ui/textarea';
import { Checkbox } from '../ui/checkbox';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Recording Payment...
        </>
      ) : (
        <>
          <DollarSign className="mr-2 h-4 w-4" />
          Record Payment
        </>
      )}
    </Button>
  );
}

const initialState: PaymentActionState = {
  message: null,
  error: null,
  errors: {},
};

type AddPaymentFormProps = {
    students: UserData[];
    courses: Course[];
}

export default function AddPaymentForm({ students, courses }: AddPaymentFormProps) {
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction] = useActionState(addPayment, initialState);
    
    const [paymentDate, setPaymentDate] = useState<Date | undefined>(new Date());

    useEffect(() => {
        if (state.message) {
            formRef.current?.reset();
            setPaymentDate(new Date());
        }
    }, [state.message]);

    return (
        <Card>
            <form ref={formRef} action={formAction}>
                <CardHeader>
                    <CardTitle>Record New Payment</CardTitle>
                    <CardDescription>
                        Log a new payment received from a student.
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
                        <Label htmlFor="studentId">Student</Label>
                        <Select name="studentId" required>
                            <SelectTrigger id="studentId">
                                <SelectValue placeholder="Select a student" />
                            </SelectTrigger>
                            <SelectContent>
                                {students.map((student) => (
                                    <SelectItem key={student.id} value={student.id}>
                                        {student.name} ({student.studentNumber})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {state.errors?.studentId && <p className="text-sm font-medium text-destructive">{state.errors.studentId[0]}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label>Allocate to Courses</Label>
                        <Card className="p-4 max-h-48 overflow-y-auto">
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
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </Card>
                        {state.errors?.courseIds && <p className="text-sm font-medium text-destructive">{state.errors.courseIds[0]}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div className="space-y-2">
                           <Label htmlFor="amount">Amount</Label>
                           <div className="relative">
                               <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                               <Input id="amount" name="amount" type="number" placeholder="0.00" required step="0.01" className="pl-8" />
                           </div>
                           {state.errors?.amount && <p className="text-sm font-medium text-destructive">{state.errors.amount[0]}</p>}
                       </div>

                       <div className="space-y-2">
                           <Label htmlFor="paymentDate">Payment Date</Label>
                           <Input type="hidden" name="paymentDate" value={paymentDate ? format(paymentDate, 'yyyy-MM-dd') : ''} />
                           <Popover>
                               <PopoverTrigger asChild>
                               <Button
                                   id="paymentDate"
                                   variant={"outline"}
                                   className={cn(
                                   "w-full justify-start text-left font-normal",
                                   !paymentDate && "text-muted-foreground"
                                   )}
                               >
                                   <CalendarIcon className="mr-2 h-4 w-4" />
                                   {paymentDate ? format(paymentDate, "PPP") : <span>Pick a date</span>}
                               </Button>
                               </PopoverTrigger>
                               <PopoverContent className="w-auto p-0">
                               <Calendar
                                   mode="single"
                                   selected={paymentDate}
                                   onSelect={setPaymentDate}
                                   initialFocus
                               />
                               </PopoverContent>
                           </Popover>
                           {state.errors?.paymentDate && <p className="text-sm font-medium text-destructive">{state.errors.paymentDate[0]}</p>}
                       </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="paymentMethod">Payment Method</Label>
                        <Select name="paymentMethod" required>
                            <SelectTrigger id="paymentMethod">
                                <SelectValue placeholder="Select a method" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Cash">Cash</SelectItem>
                                <SelectItem value="Card">Card</SelectItem>
                                <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                        {state.errors?.paymentMethod && <p className="text-sm font-medium text-destructive">{state.errors.paymentMethod[0]}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Textarea id="notes" name="notes" placeholder="e.g., Invoice #1234, Course Fee" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div className="space-y-2">
                           <Label htmlFor="bankReference">Bank Reference</Label>
                           <Input id="bankReference" name="bankReference" placeholder="e.g., BR12345" required />
                           {state.errors?.bankReference && <p className="text-sm font-medium text-destructive">{state.errors.bankReference[0]}</p>}
                       </div>
                       <div className="space-y-2">
                           <Label htmlFor="companyReference">Company Reference</Label>
                           <Input id="companyReference" name="companyReference" placeholder="e.g., CR67890" required />
                            {state.errors?.companyReference && <p className="text-sm font-medium text-destructive">{state.errors.companyReference[0]}</p>}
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

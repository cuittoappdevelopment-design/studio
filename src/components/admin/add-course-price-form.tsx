'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, DollarSign, AlertCircle, CheckCircle, Calendar as CalendarIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addCoursePrice, type CoursePriceActionState } from '@/app/admin/dashboard/prices/actions';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding Price...
        </>
      ) : (
        <>
          <DollarSign className="mr-2 h-4 w-4" />
          Add Price
        </>
      )}
    </Button>
  );
}

const initialState: CoursePriceActionState = {
  message: null,
  error: null,
  errors: {},
};

export default function AddCoursePriceForm({ courseId }: { courseId: string }) {
    const formRef = useRef<HTMLFormElement>(null);
    const addPriceAction = addCoursePrice.bind(null, courseId);
    const [state, formAction] = useActionState(addPriceAction, initialState);
    
    const [validFrom, setValidFrom] = useState<Date | undefined>(new Date());

    useEffect(() => {
        if (state.message) {
            formRef.current?.reset();
            setValidFrom(new Date());
        }
    }, [state.message]);

    return (
        <Card>
            <form ref={formRef} action={formAction}>
                <CardHeader>
                    <CardTitle>Add New Price</CardTitle>
                    <CardDescription>
                        Set a new price and the date it becomes effective.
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
                       <Label htmlFor="price">Price</Label>
                       <div className="relative">
                           <DollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                           <Input id="price" name="price" type="number" placeholder="0.00" required step="0.01" className="pl-8" />
                       </div>
                       {state.errors?.price && <p className="text-sm font-medium text-destructive">{state.errors.price[0]}</p>}
                   </div>

                    <div className="space-y-2">
                        <Label htmlFor="validFrom">Effective From</Label>
                        <Input type="hidden" name="validFrom" value={validFrom ? format(validFrom, 'yyyy-MM-dd') : ''} />
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                id="validFrom"
                                variant={"outline"}
                                className={cn(
                                "w-full justify-start text-left font-normal",
                                !validFrom && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {validFrom ? format(validFrom, "PPP") : <span>Pick a date</span>}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={validFrom}
                                onSelect={setValidFrom}
                                initialFocus
                            />
                            </PopoverContent>
                        </Popover>
                        {state.errors?.validFrom && <p className="text-sm font-medium text-destructive">{state.errors.validFrom[0]}</p>}
                    </div>

                </CardContent>
                <CardFooter>
                    <SubmitButton />
                </CardFooter>
            </form>
        </Card>
    );
}

'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, PlusCircle, AlertCircle, ArrowLeft, Calendar as CalendarIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addCourse, type CourseActionState } from '../actions';
import Link from 'next/link';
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
          Adding Course...
        </>
      ) : (
        <>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Course
        </>
      )}
    </Button>
  );
}

const initialState: CourseActionState = {
  message: null,
  error: null,
  errors: {},
};

export default function AddCoursePage() {
    const router = useRouter();
    const [state, formAction] = useActionState(addCourse, initialState);
    const [validFrom, setValidFrom] = useState<Date | undefined>(new Date());
    
    useEffect(() => {
        if (state.message) {
            router.push('/admin/dashboard/courses');
        }
    }, [state.message, router]);

    return (
         <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/courses">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Course Management
                        </Link>
                    </Button>
                </div>
                <Card>
                    <form action={formAction}>
                        <CardHeader>
                            <CardTitle>Add New Course</CardTitle>
                            <CardDescription>
                                Create a new course and set its initial price. You can add modules and assignments after creating the course.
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
                            <div className="space-y-2">
                                <Label htmlFor="name">Course Name</Label>
                                <Input id="name" name="name" placeholder="e.g., Grade E" required />
                                {state.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="courseCode">Course Code</Label>
                                <Input id="courseCode" name="courseCode" placeholder="e.g., E, D, C" required />
                                <p className="text-sm text-muted-foreground">
                                    This code is used to filter relevant master modules (e.g., a code of 'D' will only show Grade D modules).
                                </p>
                                {state.errors?.courseCode && <p className="text-sm font-medium text-destructive">{state.errors.courseCode[0]}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Course Description (Optional)</Label>
                                <Textarea id="description" name="description" placeholder="A brief overview of the course." />
                                {state.errors?.description && <p className="text-sm font-medium text-destructive">{state.errors.description[0]}</p>}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                               <div className="space-y-2">
                                   <Label htmlFor="price">Initial Price</Label>
                                   <Input id="price" name="price" type="number" placeholder="0.00" required step="0.01" />
                                   {state.errors?.price && <p className="text-sm font-medium text-destructive">{state.errors.price[0]}</p>}
                               </div>

                               <div className="space-y-2">
                                   <Label htmlFor="validFrom">Price Effective From</Label>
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
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="psiraPrice">PSIRA Price (Optional)</Label>
                                <Input id="psiraPrice" name="psiraPrice" type="number" placeholder="0.00" step="0.01" />
                                <p className="text-sm text-muted-foreground">
                                    The separate registration fee for PSIRA for this course.
                                </p>
                                {state.errors?.psiraPrice && <p className="text-sm font-medium text-destructive">{state.errors.psiraPrice[0]}</p>}
                            </div>
                        </CardContent>
                        <CardFooter>
                            <SubmitButton />
                        </CardFooter>
                    </form>
                </Card>
            </div>
        </div>
    );
}

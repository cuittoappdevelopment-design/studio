'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, PlusCircle, AlertCircle, CheckCircle, CalendarIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addModuleToCourse, type ManageCourseActionState } from '@/app/admin/dashboard/courses/actions';
import type { MasterModule } from '@/app/admin/dashboard/modules/actions';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding Module...
        </>
      ) : (
        <>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Module
        </>
      )}
    </Button>
  );
}

const initialState: ManageCourseActionState = {
  message: null,
  error: null,
  errors: {},
};

export default function AddModuleForm({ courseId, activeModules }: { courseId: string, activeModules: MasterModule[] }) {
    const formRef = useRef<HTMLFormElement>(null);
    const addModuleAction = addModuleToCourse.bind(null, courseId);
    const [state, formAction] = useActionState(addModuleAction, initialState);
    const [date, setDate] = useState<Date | undefined>();

    useEffect(() => {
        if(state?.message) {
            formRef.current?.reset();
            setDate(undefined);
        }
    }, [state]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Add New Module</CardTitle>
            </CardHeader>
            <CardContent>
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
                    
                    <div className="space-y-2">
                        <Label>Module</Label>
                        <Select name="moduleId" required>
                            <SelectTrigger>
                                <SelectValue placeholder="Select an active module" />
                            </SelectTrigger>
                            <SelectContent>
                                {activeModules.map((mod) => (
                                    <SelectItem key={mod.id} value={mod.id}>
                                        {mod.courseCode} - {mod.description}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {state.errors?.moduleId && <p className="text-sm font-medium text-destructive">{state.errors.moduleId[0]}</p>}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Status</Label>
                            <Select name="status" defaultValue="Pending" required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Pending">Pending</SelectItem>
                                    <SelectItem value="Active">Active</SelectItem>
                                    <SelectItem value="Completed">Completed</SelectItem>
                                </SelectContent>
                            </Select>
                             {state.errors?.status && <p className="text-sm font-medium text-destructive">{state.errors.status[0]}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label>Start Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className={cn(
                                    "w-full justify-start text-left font-normal",
                                    !date && "text-muted-foreground"
                                    )}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                                </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                <Calendar
                                    mode="single"
                                    selected={date}
                                    onSelect={setDate}
                                    initialFocus
                                />
                                </PopoverContent>
                            </Popover>
                            <input type="hidden" name="date" value={date?.toISOString() ?? ''} />
                            {state.errors?.date && <p className="text-sm font-medium text-destructive">{state.errors.date[0]}</p>}
                        </div>
                    </div>
                    
                    <SubmitButton />
                </form>
            </CardContent>
        </Card>
    );
}

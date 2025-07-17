
'use client';

import { useActionState, useEffect, useRef, useMemo } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, PlusCircle, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addModuleToCourse, addAllAvailableModulesToCourse, type ManageCourseActionState, type Module } from '@/app/admin/dashboard/courses/actions';
import type { MasterModule } from '@/app/admin/dashboard/modules/actions';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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

function AddAllButton({ disabled }: { disabled?: boolean }) {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" variant="secondary" disabled={disabled || pending} className="w-full">
             {pending ? (
                <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adding All...
                </>
            ) : (
                <>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add All Available
                </>
            )}
        </Button>
    )
}

const initialState: ManageCourseActionState = {
  message: null,
  error: null,
  errors: {},
};

export default function AddModuleForm({ courseId, allRelevantModules, existingModules }: { courseId: string, allRelevantModules: MasterModule[], existingModules: Module[] }) {
    const formRef = useRef<HTMLFormElement>(null);
    const addModuleAction = addModuleToCourse.bind(null, courseId);
    const addAllAction = addAllAvailableModulesToCourse.bind(null, courseId);
    const [singleAddState, singleAddFormAction] = useActionState(addModuleAction, initialState);
    const [addAllState, addAllFormAction] = useActionState(addAllAction, initialState);

    const state = singleAddState.error || singleAddState.message ? singleAddState : addAllState;

    useEffect(() => {
        if(singleAddState?.message) {
            formRef.current?.reset();
        }
    }, [singleAddState]);

    const availableModules = useMemo(() => {
        const existingMasterModuleIds = new Set(existingModules.map(m => m.masterModuleId));
        return allRelevantModules.filter(m => !existingMasterModuleIds.has(m.id));
    }, [allRelevantModules, existingModules]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Add New Module</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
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
                    
                    <form ref={formRef} action={singleAddFormAction} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Module</Label>
                            <Select name="moduleId" required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select an active module" />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableModules.length > 0 ? (
                                        availableModules.map((mod) => (
                                            <SelectItem key={mod.id} value={mod.id}>
                                                {mod.courseCode} - {mod.description}
                                            </SelectItem>
                                        ))
                                    ) : (
                                        <div className="p-4 text-center text-sm text-muted-foreground">No new modules available to add.</div>
                                    )}
                                </SelectContent>
                            </Select>
                            {state.errors?.moduleId && <p className="text-sm font-medium text-destructive">{state.errors.moduleId[0]}</p>}
                        </div>
                        
                        <SubmitButton />
                    </form>
                    
                    <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-background px-2 text-muted-foreground">Or</span>
                    </div>

                    <form action={addAllFormAction}>
                        {availableModules.map(mod => (
                            <input key={mod.id} type="hidden" name="moduleIds" value={mod.id} />
                        ))}
                        <AddAllButton disabled={availableModules.length === 0} />
                    </form>
                </div>
            </CardContent>
        </Card>
    );
}

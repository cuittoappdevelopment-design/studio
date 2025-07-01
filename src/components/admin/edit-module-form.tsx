'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { updateModule, type ModuleUpdateState } from '@/app/admin/dashboard/modules/actions';
import type { MasterModule } from '@/app/admin/dashboard/modules/actions';
import { Checkbox } from '@/components/ui/checkbox';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save Changes
        </>
      )}
    </Button>
  );
}

const initialState: ModuleUpdateState = {
  message: null,
  error: null,
  errors: {},
};

export default function EditModuleForm({ module }: { module: MasterModule }) {
  const [state, formAction] = useActionState(updateModule, initialState);
  
  return (
    <Card>
      <form action={formAction}>
        <CardHeader>
          <CardTitle>Edit Module</CardTitle>
          <CardDescription>
            Update the details for this module. Course code cannot be changed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <input type="hidden" name="id" value={module.id} />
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
                <Label>Course Code</Label>
                <Input defaultValue={module.courseCode} disabled />
            </div>

            <div className="space-y-2">
                <Label htmlFor="description">Module Description</Label>
                <Textarea id="description" name="description" defaultValue={module.description} required rows={4} />
                {state.errors?.description && <p className="text-sm font-medium text-destructive">{state.errors.description[0]}</p>}
            </div>

            <div className="flex items-center space-x-3">
                <Checkbox id="active" name="active" defaultChecked={module.active} />
                <div className="grid gap-1.5 leading-none">
                    <Label htmlFor="active" className="cursor-pointer">
                        Active
                    </Label>
                    <p className="text-sm text-muted-foreground">
                        Active modules can be added to courses. Inactive modules cannot.
                    </p>
                </div>
            </div>

        </CardContent>
        <CardFooter>
            <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  )
}

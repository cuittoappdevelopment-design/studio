'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Loader2, Check, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { saveRollCall, type RollCallState } from '@/app/admin/dashboard/roll-call/actions';
import type { UserData } from '@/app/admin/dashboard/actions';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : (
        <>
          <Check className="mr-2 h-4 w-4" />
          Save Attendance
        </>
      )}
    </Button>
  );
}

const initialState: RollCallState = {
  message: null,
  error: null,
};

type RollCallFormProps = {
    students: UserData[];
    todaysAttendance: Record<string, 'present' | 'absent' | 'late'>;
}

export default function RollCallForm({ students, todaysAttendance }: RollCallFormProps) {
  const [state, formAction] = useActionState(saveRollCall, initialState);

  if (students.length === 0) {
    return (
        <Card>
            <CardContent className="pt-6">
                <p className="text-muted-foreground text-center">There are no students to take roll call for.</p>
            </CardContent>
        </Card>
    );
  }

  return (
    <Card>
        <CardHeader>
            <CardTitle>Today's Attendance</CardTitle>
            <CardDescription>Mark each student as Present, Absent, or Late.</CardDescription>
        </CardHeader>
      <form action={formAction}>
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
          
          <div className="space-y-4">
            {students.map((student) => (
                <div key={student.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 rounded-lg border gap-4">
                    <div>
                        <p className="font-medium">{student.name}</p>
                        <p className="text-sm text-muted-foreground">{student.studentNumber}</p>
                    </div>
                    <RadioGroup 
                        name={student.id} 
                        defaultValue={todaysAttendance[student.id] || 'present'} 
                        className="flex gap-4"
                        aria-label={`Attendance for ${student.name}`}
                    >
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="present" id={`${student.id}-present`} />
                            <Label htmlFor={`${student.id}-present`}>Present</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="absent" id={`${student.id}-absent`} />
                            <Label htmlFor={`${student.id}-absent`}>Absent</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="late" id={`${student.id}-late`} />
                            <Label htmlFor={`${student.id}-late`}>Late</Label>
                        </div>
                    </RadioGroup>
                </div>
            ))}
          </div>

        </CardContent>
        <CardFooter>
          <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  );
}

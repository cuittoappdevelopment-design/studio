
'use client';

import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, UserPlus, AlertCircle, Info } from 'lucide-react';
import { signup, type State } from '@/app/signup/actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { PasswordInput } from '../ui/password-input';
import { Separator } from '../ui/separator';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Signing Up...
        </>
      ) : (
        <>
          <UserPlus className="mr-2 h-4 w-4" />
          Sign Up
        </>
      )}
    </Button>
  );
}

const initialState: State = {
  message: null,
  errors: {},
  success: false,
};

export default function SignupForm() {
  const [state, formAction] = useActionState(signup, initialState);
  const router = useRouter();
  const [studentNumber, setStudentNumber] = useState('');

  useEffect(() => {
    if (state.success) {
      setTimeout(() => {
        router.push('/login');
      }, 3000);
    }
  }, [state.success, router]);


  return (
    <Card>
      <form action={formAction}>
        <CardContent className="space-y-4 pt-6">
          {state?.message && (
             <Alert variant={state.success ? "default" : "destructive"} className={state.success ? 'bg-green-50 border-green-200 text-green-800' : ''}>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{state.success ? "Success!" : "Signup Failed"}</AlertTitle>
              <AlertDescription>
                {state.message}
              </AlertDescription>
            </Alert>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name(s)</Label>
              <Input
                id="firstName"
                name="firstName"
                type="text"
                placeholder="John"
                required
                aria-describedby="firstName-error"
              />
              <div id="firstName-error" aria-live="polite" aria-atomic="true">
                {state?.errors?.firstName &&
                  <p className="text-sm font-medium text-destructive">{state.errors.firstName[0]}</p>
                }
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="surname">Surname</Label>
              <Input
                id="surname"
                name="surname"
                type="text"
                placeholder="Doe"
                required
                aria-describedby="surname-error"
              />
              <div id="surname-error" aria-live="polite" aria-atomic="true">
                {state?.errors?.surname &&
                  <p className="text-sm font-medium text-destructive">{state.errors.surname[0]}</p>
                }
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="student@example.com"
              required
              aria-describedby="email-error"
            />
            <div id="email-error" aria-live="polite" aria-atomic="true">
              {state?.errors?.email &&
                <p className="text-sm font-medium text-destructive">{state.errors.email[0]}</p>
              }
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              name="password"
              placeholder="••••••••"
              required
              aria-describedby="password-error"
            />
             <div id="password-error" aria-live="polite" aria-atomic="true">
              {state?.errors?.password &&
                <p className="text-sm font-medium text-destructive">{state.errors.password[0]}</p>
              }
            </div>
          </div>
          <Separator />
           <div className="space-y-3">
             <div className="flex items-center gap-2">
              <Info className="h-5 w-5 text-muted-foreground" />
              <h4 className="font-semibold">Already a Student?</h4>
             </div>
            <p className="text-sm text-muted-foreground">
              If you have an existing student number, enter it and your unique authentication code to link this new account to your profile.
            </p>
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="studentNumber">Student Number (Optional)</Label>
                    <Input
                      id="studentNumber"
                      name="studentNumber"
                      type="text"
                      placeholder="e.g., stu20240001"
                      aria-describedby="studentNumber-error"
                      value={studentNumber}
                      onChange={(e) => setStudentNumber(e.target.value)}
                    />
                    <div id="studentNumber-error" aria-live="polite" aria-atomic="true">
                      {state?.errors?.studentNumber &&
                        <p className="text-sm font-medium text-destructive">{state.errors.studentNumber[0]}</p>
                      }
                    </div>
                </div>
                {studentNumber && (
                    <div className="space-y-2">
                        <Label htmlFor="authCode">Authentication Code</Label>
                        <Input
                        id="authCode"
                        name="authCode"
                        type="text"
                        placeholder="Enter your secret code"
                        required
                        aria-describedby="authCode-error"
                        />
                         <div id="authCode-error" aria-live="polite" aria-atomic="true">
                            {state?.errors?.authCode &&
                                <p className="text-sm font-medium text-destructive">{state.errors.authCode[0]}</p>
                            }
                        </div>
                    </div>
                )}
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

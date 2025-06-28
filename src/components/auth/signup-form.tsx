'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, UserPlus, AlertCircle } from 'lucide-react';
import { signup, type State } from '@/app/signup/actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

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
};

export default function SignupForm() {
  const [state, formAction] = useActionState(signup, initialState);

  return (
    <Card>
      <form action={formAction}>
        <CardContent className="space-y-4 pt-6">
          {state?.message && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Signup Failed</AlertTitle>
              <AlertDescription>
                {state.message}
              </AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              name="name"
              type="text"
              placeholder="John Doe"
              required
              aria-describedby="name-error"
            />
            <div id="name-error" aria-live="polite" aria-atomic="true">
              {state?.errors?.name &&
                <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>
              }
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
            <Label htmlFor="identityNumber">Identity Number</Label>
            <Input
              id="identityNumber"
              name="identityNumber"
              type="text"
              placeholder="e.g., National ID"
              required
              aria-describedby="identity-number-error"
            />
             <div id="identity-number-error" aria-live="polite" aria-atomic="true">
              {state?.errors?.identityNumber &&
                <p className="text-sm font-medium text-destructive">{state.errors.identityNumber[0]}</p>
              }
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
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
        </CardContent>
        <CardFooter>
          <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  );
}

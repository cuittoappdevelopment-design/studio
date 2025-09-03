
'use client';

import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, LogIn, AlertCircle, Mail } from 'lucide-react';
import { login, type State } from '@/app/login/actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { PasswordInput } from '../ui/password-input';
import { auth } from '@/lib/firebase';
import { sendEmailVerification, signInWithEmailAndPassword } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Signing In...
        </>
      ) : (
        <>
          <LogIn className="mr-2 h-4 w-4" />
          Sign In
        </>
      )}
    </Button>
  );
}

const initialState: State = {
  message: null,
  errors: {},
  user: null,
};

export default function LoginForm() {
  const [state, formAction] = useActionState(login, initialState);
  const router = useRouter();
  const { toast } = useToast();
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (state.user?.uid) {
      localStorage.setItem('loggedInUserEmail', state.user.email || '');
      localStorage.setItem('loggedInUserRoles', JSON.stringify(state.user.roles || []));
      router.push('/dashboard');
    }
  }, [state.user, router]);
  
  const handleResendVerification = async () => {
    if (!state.emailForVerification) return;
    
    setResending(true);
    try {
      // To resend, we need the user object. We can get this by signing in again
      // without triggering the full form action state update.
      const userCredential = await signInWithEmailAndPassword(auth, state.emailForVerification, document.querySelector<HTMLInputElement>('input[name="password"]')?.value || '');
      if (userCredential.user) {
        await sendEmailVerification(userCredential.user);
        toast({
          title: 'Verification Email Sent',
          description: 'A new verification link has been sent to your email address.',
        });
      }
    } catch (error) {
      console.error("Error resending verification email:", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to resend verification email. Please try again.',
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <Card>
      <form action={formAction}>
        <CardContent className="space-y-4 pt-6">
          {state?.message && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Login Failed</AlertTitle>
              <AlertDescription>
                {state.message}
                 {state.emailNotVerified && (
                  <Button
                    type="button"
                    variant="link"
                    className="p-0 h-auto mt-2 text-destructive-foreground font-semibold"
                    onClick={handleResendVerification}
                    disabled={resending}
                  >
                    {resending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                    {resending ? 'Sending...' : 'Resend Verification Email'}
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="user@example.com"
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
        </CardContent>
        <CardFooter>
          <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  );
}

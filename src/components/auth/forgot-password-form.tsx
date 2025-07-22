
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, AlertCircle, CheckCircle, Mail } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { auth } from '@/lib/firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import { z } from 'zod';

const ResetSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
});


export default function ForgotPasswordForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get('email') as string;

    const validatedFields = ResetSchema.safeParse({ email });
    if (!validatedFields.success) {
      setError(validatedFields.error.flatten().fieldErrors.email?.[0] || 'Invalid email address.');
      setLoading(false);
      return;
    }

    try {
      await sendPasswordResetEmail(auth, validatedFields.data.email);
      setSubmitted(true);
    } catch (err: any) {
        console.error("Firebase Password Reset Error: ", err);
        // Provide more specific feedback for common errors.
        if (err.code === 'auth/invalid-api-key') {
            setError('Invalid Firebase API Key. Please check your .env file.');
        } else if (err.code === 'auth/missing-continue-uri') {
            setError('A "continue URL" is required. This may need to be configured in your Firebase Console.');
        } else if (err.code === 'auth/user-not-found') {
             // For security, we still show the success message if the user is not found,
             // to prevent email enumeration.
             setSubmitted(true);
        } else {
            setError(`An unexpected error occurred: ${err.message}. Please check the console for more details.`);
        }
    } finally {
        setLoading(false);
    }
  };

  if (submitted) {
    return (
        <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
            <CheckCircle className="h-4 w-4" />
            <AlertTitle>Request Sent</AlertTitle>
            <AlertDescription>If an account with that email exists, a password reset link has been sent.</AlertDescription>
        </Alert>
    )
  }

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4 pt-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Request Failed</AlertTitle>
              <AlertDescription>
                {error}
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
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? (
                <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
                </>
            ) : (
                <>
                <Mail className="mr-2 h-4 w-4" />
                Send Reset Link
                </>
            )}
            </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

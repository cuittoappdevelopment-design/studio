
import { Target } from 'lucide-react';
import Link from 'next/link';
import LoginForm from '@/components/auth/login-form';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';

export default async function LoginPage() {
  const companyDetails = await getCompanyDetails();
  const appName = companyDetails?.appName || 'CuittoTraining';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link href="/" className="flex items-center gap-2 mb-4">
            <Target className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold font-headline">{appName}</span>
          </Link>
          <h1 className="text-2xl font-bold font-headline">Login</h1>
          <p className="text-muted-foreground">Welcome back! Sign in to access your dashboard.</p>
        </div>
        <LoginForm />
        <div className="mt-4 text-center text-sm text-muted-foreground">
            <Link
                href="/forgot-password"
                className="underline-offset-4 hover:underline hover:text-primary"
            >
                Forgot password?
            </Link>
        </div>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Sign Up
          </Link>
        </p>
         <p className="mt-4 text-center text-sm text-muted-foreground">
            <Link href="/" className="font-medium text-primary hover:underline">
                Back to Home
            </Link>
        </p>
      </div>
    </div>
  );
}


import { Target } from 'lucide-react';
import Link from 'next/link';
import SignupForm from '@/components/auth/signup-form';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';

export default async function SignupPage() {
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
          <h1 className="text-2xl font-bold font-headline">Create an Account</h1>
          <p className="text-muted-foreground">Join to start mapping your career path.</p>
        </div>
        <SignupForm />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign In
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

import { Target } from 'lucide-react';
import Link from 'next/link';
import ForgotPasswordForm from '@/components/auth/forgot-password-form';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';

export default async function ForgotPasswordPage() {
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
          <h1 className="text-2xl font-bold font-headline">Forgot Password</h1>
          <p className="text-muted-foreground">Enter your email to receive a reset link.</p>
        </div>
        <ForgotPasswordForm />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Remember your password?{' '}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

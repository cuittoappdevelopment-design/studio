import { Target, Shield } from 'lucide-react';
import Link from 'next/link';
import AdminLoginForm from '@/components/auth/admin-login-form';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';

export default async function AdminLoginPage() {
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
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold font-headline">Admin Login</h1>
          </div>
          <p className="text-muted-foreground">Sign in to access the admin panel.</p>
        </div>
        <AdminLoginForm />
         <div className="mt-4 text-center text-sm text-muted-foreground">
            <Link
                href="/forgot-password"
                className="underline-offset-4 hover:underline hover:text-primary"
            >
                Forgot password?
            </Link>
        </div>
      </div>
    </div>
  );
}

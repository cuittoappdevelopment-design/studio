import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';

export default async function Home() {
  const companyDetails = await getCompanyDetails();
  const appName = companyDetails?.appName || 'CuittoTraining';

  return (
    <div className="flex flex-col min-h-screen">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center gap-2">
                {companyDetails?.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={companyDetails.logoUrl}
                    alt={`${appName} Logo`}
                    className="h-8 w-8 shrink-0 object-contain"
                  />
                ) : (
                  <Target className="h-8 w-8 text-primary" />
                )}
                <span className="text-xl font-bold font-headline">{appName}</span>
            </Link>
          </div>
          <nav className="hidden md:flex items-center gap-2">
            <Button asChild variant="ghost">
                <Link href="/courses">Courses</Link>
            </Button>
            <Button asChild variant="ghost">
                <Link href="/contact">Contact</Link>
            </Button>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost">
              <Link href="/login">
                Sign In
              </Link>
            </Button>
            <Button asChild>
                <Link href="/signup">
                    Sign Up
                </Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="flex-1 flex items-center">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center space-y-6 text-center">
              <div className="max-w-3xl">
                <Badge variant="secondary" className="mb-4">Powered by AI</Badge>
                <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl font-headline text-primary">
                  Chart Your Career Path
                </h1>
                <p className="mx-auto max-w-[700px] text-foreground/80 md:text-xl mt-4">
                  {appName} uses AI to analyze your skills, identify gaps for your dream job, and generate a personalized learning path to get you there.
                </p>
              </div>
              <div className="space-x-4">
                <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90">
                  <Link href="/signup">
                    Get Started <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="py-6 w-full">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-muted-foreground">
          <p>© 2024 {appName}. All rights reserved.</p>
          <p className="mt-2">
            <Link href="/admin/login" className="hover:underline">Admin Login</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}

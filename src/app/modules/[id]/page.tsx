
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Target, Menu, ArrowLeft, BookOpen, Goal, Lightbulb } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';
import { getModuleById } from '@/app/admin/dashboard/modules/actions';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { enhanceModule } from '@/ai/flows/module-enhancer';
import { Separator } from '@/components/ui/separator';

export default async function ModuleDetailPage({ params }: { params: { id: string } }) {
  const companyDetails = await getCompanyDetails();
  const appName = companyDetails?.appName || 'CuittoTraining';
  
  const module = await getModuleById(params.id);

  if (!module) {
    return (
        <div className="flex flex-col min-h-screen">
         <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
                <Link href="/" className="flex items-center gap-2">
                    <Target className="h-8 w-8 text-primary" />
                    <span className="text-xl font-bold font-headline">{appName}</span>
                </Link>
            </div>
         </header>
         <main className="flex-1 flex items-center justify-center">
             <Card>
                <CardHeader>
                    <CardTitle>Module Not Found</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>The module you are looking for does not exist.</p>
                    <Button asChild variant="link" className="px-0">
                        <Link href="/courses">Back to courses</Link>
                    </Button>
                </CardContent>
             </Card>
         </main>
        </div>
    )
  }

  const enhancedData = await enhanceModule({ moduleDescription: module.description });

  return (
    <div className="flex flex-col min-h-screen">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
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
          <nav className="hidden md:flex items-center gap-2">
            <Button asChild variant="ghost">
                <Link href="/courses">Courses</Link>
            </Button>
            <Button asChild variant="ghost">
                <Link href="/contact">Contact</Link>
            </Button>
          </nav>
          <div className="hidden md:flex items-center gap-2">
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
          <div className="md:hidden">
              <Sheet>
                  <SheetTrigger asChild>
                      <Button variant="ghost" size="icon">
                          <Menu className="h-6 w-6" />
                          <span className="sr-only">Toggle navigation menu</span>
                      </Button>
                  </SheetTrigger>
                  <SheetContent side="right">
                      <div className="grid gap-4 p-4">
                           <Link href="/" className="flex items-center gap-2">
                              <Target className="h-6 w-6 text-primary" />
                              <span className="text-lg font-bold font-headline">{appName}</span>
                          </Link>
                          <nav className="grid gap-2">
                              <Button asChild variant="ghost" className="justify-start">
                                  <Link href="/courses">Courses</Link>
                              </Button>
                              <Button asChild variant="ghost" className="justify-start">
                                  <Link href="/contact">Contact</Link>
                              </Button>
                          </nav>
                          <div className="grid gap-2">
                              <Button asChild>
                                <Link href="/login">Sign In</Link>
                              </Button>
                              <Button asChild variant="outline">
                                <Link href="/signup">Sign Up</Link>
                              </Button>
                          </div>
                      </div>
                  </SheetContent>
              </Sheet>
          </div>
        </div>
      </header>
      <main className="flex-1 bg-background py-12 md:py-20">
        <section className="container px-4 md:px-6">
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="mb-4">
                <Button asChild variant="outline">
                    <Link href="/courses">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to All Courses
                    </Link>
                </Button>
            </div>
            
            <Card>
                <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                        <CardTitle className="text-3xl font-bold font-headline text-primary">{module.description}</CardTitle>
                        <Badge variant="secondary" className="text-lg whitespace-nowrap">{module.courseCode}</Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <h3 className="font-semibold text-lg flex items-center mb-2">
                            <BookOpen className="h-5 w-5 mr-2" />
                            Module Overview
                        </h3>
                        <p className="text-muted-foreground">{enhancedData.enhancedDescription}</p>
                    </div>

                    <Separator />

                     <div>
                        <h3 className="font-semibold text-lg flex items-center mb-3">
                            <Goal className="h-5 w-5 mr-2" />
                            Learning Objectives
                        </h3>
                        <ul className="space-y-2 list-disc pl-5 text-muted-foreground">
                            {enhancedData.learningObjectives.map((objective, index) => (
                                <li key={index}>{objective}</li>
                            ))}
                        </ul>
                    </div>

                    <Separator />

                    <div>
                        <h3 className="font-semibold text-lg flex items-center mb-3">
                            <Lightbulb className="h-5 w-5 mr-2" />
                            Real-World Applications
                        </h3>
                        <ul className="space-y-2 list-disc pl-5 text-muted-foreground">
                            {enhancedData.realWorldApplications.map((app, index) => (
                                <li key={index}>{app}</li>
                            ))}
                        </ul>
                    </div>

                </CardContent>
            </Card>
            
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



import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Target, Menu, BookOpen, ClipboardCheck, Tag, CheckSquare, ListOrdered } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';
import { getCourseById } from '@/app/admin/dashboard/courses/actions';
import { getPricesForCourse } from '@/app/admin/dashboard/prices/actions';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { parseISO } from 'date-fns';

export default async function CourseDetailPage({ params }: { params: { id: string } }) {
  const companyDetails = await getCompanyDetails();
  const appName = companyDetails?.appName || 'CuittoTraining';
  
  const course = await getCourseById(params.id);
  const prices = await getPricesForCourse(params.id);

  let currentPrice: number | undefined;
  if (prices.length > 0) {
      const now = new Date();
      const validPrices = prices.filter(p => parseISO(p.validFrom) <= now);
      if (validPrices.length > 0) {
          // Prices are already sorted by date desc in the action
          currentPrice = validPrices[0].price;
      }
  }

  if (!course) {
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
                    <CardTitle>Course Not Found</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>The course you are looking for does not exist.</p>
                    <Button asChild variant="link" className="px-0">
                        <Link href="/courses">Back to all courses</Link>
                    </Button>
                </CardContent>
             </Card>
         </main>
        </div>
    )
  }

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
                      <SheetHeader className="sr-only">
                          <SheetTitle>Navigation Menu</SheetTitle>
                      </SheetHeader>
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
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="md:col-span-1">
                <Card className="overflow-hidden">
                    <div className="relative h-64 w-full">
                        <Image
                            src={course.imageUrl || "https://placehold.co/600x400.png"}
                            alt={course.name}
                            fill
                            className="object-cover"
                        />
                    </div>
                    <CardContent className="p-4">
                        <div className="space-y-3">
                             <div className="flex items-center gap-2 text-lg">
                                <Tag className="h-5 w-5 text-muted-foreground"/>
                                <span className="text-muted-foreground font-semibold">
                                    {currentPrice !== undefined ? `R ${currentPrice.toFixed(2)}` : 'Contact for price'}
                                </span>
                            </div>
                            <Button asChild className="w-full text-base" size="lg">
                                <Link href="/signup">Enroll Now</Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
            <div className="md:col-span-2 space-y-8">
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl font-headline text-primary">
                          {course.name}
                        </h1>
                         {course.courseCode && <Badge variant="secondary" className="text-lg">{course.courseCode}</Badge>}
                    </div>
                    <p className="text-foreground/80 md:text-xl mt-4">
                      {course.description || 'Detailed course information.'}
                    </p>
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                    <h2 className="text-2xl font-semibold flex items-center gap-2">
                        <BookOpen className="h-6 w-6" /> Modules ({(course.modules || []).length})
                    </h2>
                     <Card>
                        <CardContent className="p-6">
                            {(course.modules && course.modules.length > 0) ? (
                                <ul className="space-y-3">
                                    {course.modules.map(module => (
                                        <li key={module.id}>
                                            <Link href={`/modules/${module.masterModuleId}`} className="flex items-center gap-3 group hover:bg-muted/50 p-2 rounded-md transition-colors">
                                                <div className="bg-secondary p-2 rounded-md group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                                    <ListOrdered className="h-4 w-4 text-secondary-foreground group-hover:text-primary-foreground transition-colors" />
                                                </div>
                                                <span className="group-hover:text-primary transition-colors">{module.name}</span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-muted-foreground">No modules listed for this course.</p>
                            )}
                        </CardContent>
                     </Card>
                </div>
                <div className="space-y-4">
                    <h2 className="text-2xl font-semibold flex items-center gap-2">
                        <ClipboardCheck className="h-6 w-6" /> Assignments ({(course.assignments || []).length})
                    </h2>
                    <Card>
                        <CardContent className="p-6">
                            {(course.assignments && course.assignments.length > 0) ? (
                                <ul className="space-y-3">
                                    {course.assignments.map(assignment => (
                                        <li key={assignment.id} className="flex items-center gap-3">
                                            <div className="bg-secondary p-2 rounded-md">
                                                <CheckSquare className="h-4 w-4 text-secondary-foreground" />
                                            </div>
                                            <span className="flex-grow">{assignment.name}</span>
                                            <Badge variant="outline">{assignment.weight}%</Badge>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-muted-foreground">No assignments listed for this course.</p>
                            )}
                        </CardContent>
                     </Card>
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

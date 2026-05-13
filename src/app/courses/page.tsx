import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Target, BookCopy, Tag, Menu, ListOrdered } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';
import { getCoursesWithCurrentPrices } from '@/app/admin/dashboard/prices/actions';
import { getCurrentPsiraReportPrice } from '@/app/admin/dashboard/psira-prices/actions';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';

export default async function CoursesPage() {
  const companyDetails = await getCompanyDetails();
  const appName = companyDetails?.appName || 'CuittoTraining';
  const courses = await getCoursesWithCurrentPrices();
  const currentPsiraPrice = await getCurrentPsiraReportPrice();

  const gradeOrder = ['E', 'D', 'C', 'B', 'A', 'AR'];
  const sortedCourses = courses.sort((a, b) => {
    const gradeA = a.courseCode ? gradeOrder.indexOf(a.courseCode.toUpperCase()) : -1;
    const gradeB = b.courseCode ? gradeOrder.indexOf(b.courseCode.toUpperCase()) : -1;

    if (gradeA === -1 && gradeB === -1) return a.name.localeCompare(b.name);
    if (gradeA === -1) return 1;
    if (gradeB === -1) return -1;

    return gradeA - gradeB;
  });

  const getCourseHint = (courseName: string): string => {
      const upperCaseName = courseName.toUpperCase();
      if (upperCaseName.includes("AR")) return "armed response";
      if (upperCaseName.includes("GRADE A")) return "security supervisor";
      if (upperCaseName.includes("GRADE B")) return "security technology";
      if (upperCaseName.includes("GRADE C")) return "emergency services";
      if (upperCaseName.includes("GRADE D")) return "access control";
      if (upperCaseName.includes("GRADE E")) return "security training";
      return "education training";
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
          <div className="mb-12 text-center">
            <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl font-headline text-primary">
              Our Courses
            </h1>
            <p className="mx-auto max-w-[700px] text-foreground/80 md:text-xl mt-4">
              Explore our catalog of courses designed to help you achieve your career goals.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
             {sortedCourses.length > 0 ? (
                sortedCourses.map((course) => {
                    const psiraPrice = currentPsiraPrice?.price || 0;
                    const totalPrice = (course.price || 0) + psiraPrice;
                    return (
                        <Link key={course.id} href={`/courses/${course.id}`} className="flex flex-col">
                        <Card className="flex-1 flex flex-col overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1">
                            <div className="relative h-48 w-full">
                                <Image
                                    src={course.imageUrl || "https://placehold.co/600x400.png"}
                                    alt={course.name}
                                    fill
                                    className="object-cover"
                                    data-ai-hint={getCourseHint(course.name)}
                                />
                            </div>
                            <CardHeader>
                            <div className="flex items-start justify-between gap-2">
                                <CardTitle className="text-lg">{course.name}</CardTitle>
                                {course.courseCode && <Badge variant="secondary" className="whitespace-nowrap">{course.courseCode}</Badge>}
                            </div>
                            </CardHeader>
                            <CardContent className="flex-1 flex flex-col justify-between">
                            <p className="text-sm text-muted-foreground mb-4 line-clamp-3">{course.description || 'No description available.'}</p>
                            <div className="space-y-3 border-t pt-3 mt-auto">
                                <div className="flex items-center gap-2 text-sm">
                                    <ListOrdered className="h-4 w-4 text-muted-foreground"/>
                                    <span className="text-muted-foreground">{(course.modules || []).length} Modules</span>
                                </div>
                                <div className="space-y-1 text-sm">
                                    {course.price !== undefined && (
                                        <div className="flex justify-between items-center text-muted-foreground">
                                            <span>Course Price:</span>
                                            <span className="font-mono">R {course.price.toFixed(2)}</span>
                                        </div>
                                    )}
                                     {psiraPrice > 0 && (
                                        <div className="flex justify-between items-center text-muted-foreground">
                                            <span>PSIRA Report Price:</span>
                                            <span className="font-mono">R {psiraPrice.toFixed(2)}</span>
                                        </div>
                                    )}
                                    <Separator />
                                    <div className="flex justify-between items-center font-semibold">
                                        <span>Total Price:</span>
                                        <span className="font-mono text-base">
                                            {totalPrice > 0 ? `R ${totalPrice.toFixed(2)}` : 'Contact for price'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            </CardContent>
                        </Card>
                        </Link>
                    )
                })
            ) : (
                <div className="col-span-full text-center py-12 text-muted-foreground">
                    <p>No courses have been created yet. Please check back later.</p>
                </div>
            )}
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

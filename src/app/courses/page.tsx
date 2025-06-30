import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Target } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';

const courses = [
  {
    title: 'Introduction to Web Development',
    description: 'Learn the fundamentals of HTML, CSS, and JavaScript to build your first website from scratch.',
    category: 'Beginner',
    duration: '6 Weeks',
    imageUrl: 'https://placehold.co/600x400.png',
    imageHint: 'web development code'
  },
  {
    title: 'Advanced React Patterns',
    description: 'Dive deep into advanced React concepts like hooks, context, and performance optimization.',
    category: 'Advanced',
    duration: '8 Weeks',
    imageUrl: 'https://placehold.co/600x400.png',
    imageHint: 'react logo'
  },
  {
    title: 'Data Science with Python',
    description: 'Explore data analysis, visualization, and machine learning using Python libraries like Pandas and Scikit-learn.',
    category: 'Intermediate',
    duration: '12 Weeks',
    imageUrl: 'https://placehold.co/600x400.png',
    imageHint: 'data science chart'
  },
  {
    title: 'UI/UX Design Fundamentals',
    description: 'Master the principles of user-centric design, wireframing, and prototyping with Figma.',
    category: 'Beginner',
    duration: '4 Weeks',
    imageUrl: 'https://placehold.co/600x400.png',
    imageHint: 'ui design wireframe'
  },
];

export default async function CoursesPage() {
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
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {courses.map((course) => (
              <Card key={course.title} className="flex flex-col overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1">
                <div className="relative h-48 w-full">
                    <Image
                        src={course.imageUrl}
                        alt={course.title}
                        fill
                        className="object-cover"
                        data-ai-hint={course.imageHint}
                    />
                </div>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg">{course.title}</CardTitle>
                    <Badge variant="secondary" className="whitespace-nowrap">{course.category}</Badge>
                  </div>
                  <CardDescription>
                    Duration: {course.duration}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-sm text-muted-foreground">{course.description}</p>
                </CardContent>
              </Card>
            ))}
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

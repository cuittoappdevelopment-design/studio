import Link from 'next/link';
import { getCourses, type Course } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { BookCopy, PlusCircle, ArrowRight, Book, BookMarked, ClipboardCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

function CourseItem({ course }: { course: Course }) {
    return (
        <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-4">
                <Book className="h-6 w-6 text-primary" />
                <div>
                    <div className="flex items-center gap-2">
                        <p className="font-semibold">{course.name}</p>
                        {course.courseCode && <Badge variant="secondary">{course.courseCode}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">{course.modules?.length || 0} Modules | {course.assignments?.length || 0} Assignments</p>
                </div>
            </div>
            <Button asChild variant="outline">
                <Link href={`/admin/dashboard/courses/${course.id}`}>
                    Manage <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
            </Button>
        </div>
    )
}

export default async function CourseManagementPage() {
  const courses = await getCourses();

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Course Management</h1>
                <p className="text-muted-foreground mt-1">
                    Create, view, and manage courses, modules, and assignments.
                </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
                <Button asChild variant="outline">
                    <Link href="/admin/dashboard/modules">
                        <BookMarked className="mr-2 h-4 w-4" />
                        Manage Master Modules
                    </Link>
                </Button>
                <Button asChild variant="outline">
                    <Link href="/admin/dashboard/assignments">
                        <ClipboardCheck className="mr-2 h-4 w-4" />
                        Manage Master Assignments
                    </Link>
                </Button>
                <Button asChild>
                    <Link href="/admin/dashboard/courses/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New Course
                    </Link>
                </Button>
            </div>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <BookCopy className="h-6 w-6" />
                    All Courses
                </CardTitle>
                <CardDescription>
                    A list of all created courses in the system.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {courses.length > 0 ? (
                    <div className="space-y-4">
                        {courses.map(course => (
                           <CourseItem key={course.id} course={course} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 text-muted-foreground">
                        <p>No courses have been created yet.</p>
                        <p>Click "Add New Course" to get started.</p>
                    </div>
                )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

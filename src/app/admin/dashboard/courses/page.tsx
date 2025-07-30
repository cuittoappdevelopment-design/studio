'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { getCourses, deleteCourse, type Course } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button, buttonVariants } from '@/components/ui/button';
import { BookCopy, PlusCircle, ArrowRight, BookMarked, ClipboardCheck, Trash2, Tag, Pencil, Image as ImageIcon, FileBadge, Undo2, ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';


export default function CourseManagementPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const userRole = localStorage.getItem('loggedInUserRole');
    setRole(userRole);

    async function fetchData() {
      const fetchedCourses = await getCourses();
      setCourses(fetchedCourses);
      setLoading(false);
    }
    fetchData();
  }, []);

  const canDelete = role === 'admin';

  const handleDelete = async (courseId: string) => {
    const result = await deleteCourse(courseId);

    if (result.error) {
      toast({
        variant: 'destructive',
        title: 'Deletion Failed',
        description: result.error,
      });
    } else {
      toast({
        title: 'Success',
        description: result.message,
      });
      setCourses(current => current.filter(c => c.id !== courseId));
    }
  };

  if (loading) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div>
                    <Skeleton className="h-9 w-1/2" />
                    <Skeleton className="h-5 w-3/4 mt-2" />
                </div>
                <div className="flex flex-wrap gap-2">
                    <Skeleton className="h-10 w-48" />
                    <Skeleton className="h-10 w-56" />
                    <Skeleton className="h-10 w-40" />
                </div>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/3" />
                        <Skeleton className="h-4 w-2/3 mt-2" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
  }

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
                 <Button asChild variant="outline">
                    <Link href="/admin/dashboard/prices">
                        <Tag className="mr-2 h-4 w-4" />
                        Manage Course Prices
                    </Link>
                </Button>
                <Button asChild variant="outline">
                    <Link href="/admin/dashboard/psira-prices">
                        <FileBadge className="mr-2 h-4 w-4" />
                        PSIRA Report Prices
                    </Link>
                </Button>
                 <Button asChild variant="outline">
                    <Link href="/admin/dashboard/settings/refund-deductions">
                        <Undo2 className="mr-2 h-4 w-4" />
                        Refund Deductions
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
                           <div key={course.id} className="flex items-center justify-between p-4 border rounded-lg gap-4">
                                <div className="flex items-center gap-4 flex-grow">
                                    {course.imageUrl ? (
                                        <Image src={course.imageUrl} alt={course.name} width={64} height={64} className="rounded-md object-cover h-16 w-16" />
                                    ) : (
                                        <div className="h-16 w-16 bg-muted rounded-md flex items-center justify-center">
                                            <ImageIcon className="h-8 w-8 text-muted-foreground" />
                                        </div>
                                    )}
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <p className="font-semibold">{course.name}</p>
                                            {course.courseCode && <Badge variant="secondary">{course.courseCode}</Badge>}
                                        </div>
                                        <p className="text-sm text-muted-foreground">{course.modules?.length || 0} Modules | {course.assignments?.length || 0} Assignments</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                    <Button asChild variant="outline" size="sm">
                                        <Link href={`/admin/dashboard/courses/${course.id}`}>
                                            Manage Content <ArrowRight className="ml-2 h-4 w-4" />
                                        </Link>
                                    </Button>
                                    <Button asChild variant="outline" size="sm">
                                        <Link href={`/admin/dashboard/courses/${course.id}/edit`}>
                                            <Pencil className="ml-2 h-4 w-4" />
                                            Edit
                                        </Link>
                                    </Button>
                                    {canDelete && (
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="outline" size="icon">
                                                    <Trash2 className="h-4 w-4" />
                                                    <span className="sr-only">Delete Course</span>
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This action cannot be undone. This will permanently delete the course "{course.name}" and all of its associated modules and assignments.
                                                </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction
                                                    onClick={() => handleDelete(course.id)}
                                                    className={cn(buttonVariants({ variant: "destructive" }))}
                                                >
                                                    Delete
                                                </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    )}
                                </div>
                           </div>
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

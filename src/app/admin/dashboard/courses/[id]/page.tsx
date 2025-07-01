import { getCourseById } from '../actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, BookOpen, ClipboardCheck, ListOrdered, Percent, CalendarDays, BadgeAlert } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import AddModuleForm from '@/components/admin/add-module-form';
import AddAssignmentForm from '@/components/admin/add-assignment-form';
import { getActiveModules } from '../../modules/actions';
import { getAssignments } from '../../assignments/actions';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

export default async function ManageCoursePage({ params }: { params: { id: string } }) {
    const course = await getCourseById(params.id);
    const allActiveModules = await getActiveModules();
    const masterAssignments = await getAssignments();

    if (!course) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <Card>
                        <CardHeader>
                            <CardTitle>Course Not Found</CardTitle>
                            <CardDescription>
                                The course you are trying to manage does not exist.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button asChild variant="outline">
                                <Link href="/admin/dashboard/courses">
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to Course Management
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }
    
    // Filter modules based on courseCode if it exists
    const relevantModules = course.courseCode
        ? allActiveModules.filter(module => module.courseCode.toUpperCase() === course.courseCode?.toUpperCase())
        : allActiveModules;

    const getStatusVariant = (status: string) => {
        switch (status) {
            case 'Completed': return 'default';
            case 'Active': return 'secondary';
            case 'Pending': return 'outline';
            default: return 'outline';
        }
    }

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/courses">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Course Management
                        </Link>
                    </Button>
                </div>
                
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-3xl font-bold font-headline">{course.name}</h1>
                        {course.courseCode && <Badge variant="secondary" className="text-lg">{course.courseCode}</Badge>}
                    </div>
                    <p className="text-muted-foreground mt-1">
                        {course.description || 'Manage modules and assignments for this course.'}
                    </p>
                </div>
                
                <Separator />
                
                <div className="grid md:grid-cols-2 gap-8">
                    {/* Modules Section */}
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold flex items-center gap-2">
                           <ListOrdered className="h-6 w-6" /> Modules
                        </h2>
                        <Card>
                            <CardHeader>
                                <CardTitle>Existing Modules</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {course.modules && course.modules.length > 0 ? (
                                    <ul className="space-y-3">
                                        {course.modules.map(module => (
                                            <li key={module.id} className="border-b pb-3 last:border-b-0">
                                                <p className="font-semibold">{module.name}</p>
                                                <div className="flex items-center justify-between mt-1 text-sm text-muted-foreground">
                                                     <Badge variant={getStatusVariant(module.status)} className="capitalize">{module.status}</Badge>
                                                    <div className="flex items-center gap-2">
                                                        <CalendarDays className="h-4 w-4" />
                                                        <span>{format(new Date(module.date), 'PPP')}</span>
                                                    </div>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-muted-foreground">No modules added yet.</p>
                                )}
                            </CardContent>
                        </Card>
                        <AddModuleForm courseId={course.id} activeModules={relevantModules} />
                    </div>

                    {/* Assignments Section */}
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold flex items-center gap-2">
                            <ClipboardCheck className="h-6 w-6" /> Assignments
                        </h2>
                        <Card>
                            <CardHeader>
                                <CardTitle>Existing Assignments</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {course.assignments && course.assignments.length > 0 ? (
                                     <ul className="space-y-2">
                                        {course.assignments.map(assignment => (
                                            <li key={assignment.id} className="flex justify-between items-center">
                                                <span>{assignment.name}</span>
                                                <span className="text-sm text-muted-foreground font-mono bg-muted px-2 py-1 rounded-md">{assignment.weight}%</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-muted-foreground">No assignments added yet.</p>
                                )}
                            </CardContent>
                        </Card>
                         <AddAssignmentForm courseId={course.id} masterAssignments={masterAssignments} />
                    </div>
                </div>

            </div>
        </div>
    );
}

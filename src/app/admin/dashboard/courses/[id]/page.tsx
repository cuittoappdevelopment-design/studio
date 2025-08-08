
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getCourseById, reorderCourseModules, type Course } from '../actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BookOpen, ClipboardCheck, ListOrdered } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import AddModuleForm from '@/components/admin/add-module-form';
import CourseAssignmentsList from '@/components/admin/course-assignments-list';
import AddAssignmentForm from '@/components/admin/add-assignment-form';
import { getActiveModules, type MasterModule } from '../../modules/actions';
import { getAssignments, type MasterAssignment } from '../../assignments/actions';
import { Badge } from '@/components/ui/badge';
import CourseModulesList from '@/components/admin/course-modules-list';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-40" />
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4 mt-2" />
            </div>
            <Skeleton className="h-px w-full" />
            <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                    <Skeleton className="h-7 w-1/3" />
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-48 w-full" />
                </div>
                 <div className="space-y-4">
                    <Skeleton className="h-7 w-1/3" />
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-48 w-full" />
                </div>
            </div>
        </div>
    )
}

export default function ManageCoursePage() {
    const params = useParams();
    const router = useRouter();
    const id = typeof params.id === 'string' ? params.id : '';
    const { toast } = useToast();

    const [course, setCourse] = useState<Course | null>(null);
    const [allActiveModules, setAllActiveModules] = useState<MasterModule[]>([]);
    const [masterAssignments, setMasterAssignments] = useState<MasterAssignment[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchCourseData = async () => {
        if (!id) return;
        const courseData = await getCourseById(id);
        setCourse(courseData);
    };

    useEffect(() => {
        if (!id) {
            setLoading(false);
            return;
        }

        async function fetchInitialData() {
            setLoading(true);
            const [courseData, activeModulesData, masterAssignmentsData] = await Promise.all([
                getCourseById(id),
                getActiveModules(),
                getAssignments(),
            ]);

            setCourse(courseData);
            setAllActiveModules(activeModulesData);
            setMasterAssignments(masterAssignmentsData);
            setLoading(false);
        }

        fetchInitialData();
    }, [id]);

    const handleReorder = async (moduleId: string, direction: 'up' | 'down') => {
        const result = await reorderCourseModules(id, moduleId, direction);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Error reordering module', description: result.error });
        } else {
            // Re-fetch the course data to get the new order
            await fetchCourseData();
        }
    };
    
    if (loading) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <PageSkeleton />
                </div>
            </div>
        )
    }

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
                             <Button variant="outline" onClick={() => router.back()}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back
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

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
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
                               <CourseModulesList 
                                    courseId={course.id} 
                                    modules={course.modules || []}
                                    onReorder={handleReorder}
                                    onDelete={fetchCourseData}
                                />
                            </CardContent>
                        </Card>
                        <AddModuleForm 
                            courseId={course.id} 
                            allRelevantModules={relevantModules} 
                            existingModules={course.modules || []}
                        />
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
                                <CourseAssignmentsList assignments={course.assignments || []} courseId={course.id} />
                            </CardContent>
                        </Card>
                         <AddAssignmentForm courseId={course.id} masterAssignments={masterAssignments} />
                    </div>
                </div>

            </div>
        </div>
    );
}

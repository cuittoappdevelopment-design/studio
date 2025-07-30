
'use client';

import { useState, useEffect } from 'react';
import AddClassForm from '@/components/admin/add-class-form';
import { getCourses, type Course } from '../courses/actions';
import { getUsers, type UserData } from '../actions';
import { getClasses, type ClassData } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO, isBefore, isAfter, endOfDay } from 'date-fns';
import { Clock, CheckCircle, ArrowRight, FileBadge } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import DeleteClassButton from '@/components/admin/delete-class-button';
import { getAllClassResults, type AllClassResults } from '../classes/[id]/results/actions';
import { Skeleton } from '@/components/ui/skeleton';

function formatDuration(cls: ClassData): string {
    const parts = [];
    if (cls.durationWeeks > 0) {
        parts.push(`${cls.durationWeeks} week${cls.durationWeeks > 1 ? 's' : ''}`);
    }
    if (cls.durationDays > 0) {
        parts.push(`${cls.durationDays} day${cls.durationDays > 1 ? 's' : ''}`);
    }
    if (parts.length === 0) return 'N/A';
    
    const dayTypeLabel = cls.dayType === 'working' ? 'Working' : 'Consecutive';
    return `${parts.join(', ')} (${dayTypeLabel})`;
}

function getStatus(startDate: string, endDate: string): { text: 'Upcoming' | 'Active' | 'Completed'; icon: React.ReactNode; className: string } {
    const now = new Date();
    const start = parseISO(startDate);
    const end = endOfDay(parseISO(endDate));
    
    if (isBefore(now, start)) {
        return { text: 'Upcoming', icon: <Clock className="mr-2 h-4 w-4" />, className: 'bg-yellow-100 text-yellow-800' };
    }
    if (isAfter(now, end)) {
        return { text: 'Completed', icon: <CheckCircle className="mr-2 h-4 w-4" />, className: 'bg-green-100 text-green-800' };
    }
    return { text: 'Active', icon: <Clock className="mr-2 h-4 w-4" />, className: 'bg-blue-100 text-blue-800' };
}

function ClassList({ classes, allResults }: { classes: Array<ClassData & { enrolledCount: number }>, allResults: AllClassResults }) {
    if (classes.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Scheduled Classes</CardTitle>
                    <CardDescription>A list of all past, current, and future classes.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-12 text-muted-foreground">
                        <p>No classes have been scheduled yet.</p>
                        <p>Use the form above to create the first one.</p>
                    </div>
                </CardContent>
            </Card>
        );
    }
    
    const sortedClasses = [...classes].sort((a, b) => parseISO(b.startDate).getTime() - parseISO(a.startDate).getTime());

    return (
        <Card>
            <CardHeader>
                <CardTitle>Scheduled Classes</CardTitle>
                <CardDescription>A list of all past, current, and future classes.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Class ID</TableHead>
                            <TableHead>Course</TableHead>
                            <TableHead>Instructor</TableHead>
                            <TableHead>Class Code</TableHead>
                            <TableHead>Dates</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-center">Enrolled</TableHead>
                            <TableHead>Results</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {sortedClasses.map((cls) => {
                            const status = getStatus(cls.startDate, cls.endDate);
                            
                            const classResults = allResults[cls.id] || {};
                            const enrolledStudentIds = new Set(cls.enrolledStudents.map(s => s.studentId));

                            const capturedStudentIds = Object.keys(classResults).filter(studentId => {
                                const studentResult = classResults[studentId];
                                return enrolledStudentIds.has(studentId) && studentResult && Object.keys(studentResult.modules || {}).length > 0;
                            });

                            const totalCaptured = capturedStudentIds.length;
                            const areAllCaptured = cls.enrolledCount > 0 && totalCaptured === cls.enrolledCount;

                            let lastCaptureDate: string | null = null;
                            if (areAllCaptured) {
                                const captureDates = capturedStudentIds
                                    .map(id => classResults[id].updatedAt ? parseISO(classResults[id].updatedAt!) : null)
                                    .filter((d): d is Date => d !== null);
                                
                                if (captureDates.length > 0) {
                                    const latestDate = new Date(Math.max(...captureDates.map(d => d.getTime())));
                                    lastCaptureDate = format(latestDate, 'dd/MM/yy');
                                }
                            }
                            
                            return (
                                <TableRow key={cls.id}>
                                    <TableCell>
                                        <div className="font-medium font-mono">#{cls.classIdNumber}</div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-medium">{cls.courseName}</div>
                                    </TableCell>
                                    <TableCell>{cls.instructorName}</TableCell>
                                    <TableCell>{cls.classCode}</TableCell>
                                    <TableCell>
                                        {format(parseISO(cls.startDate), 'dd MMM yyyy')} - {format(parseISO(cls.endDate), 'dd MMM yyyy')}
                                        <div className="text-sm text-muted-foreground">{formatDuration(cls)}</div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={status.className}>{status.icon}{status.text}</Badge>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        {cls.enrolledCount} / {cls.classCapacity}
                                    </TableCell>
                                    <TableCell>
                                        {areAllCaptured ? (
                                            <Badge className="bg-green-100 text-green-800 hover:bg-green-100/80">
                                                <CheckCircle className="mr-1.5 h-3 w-3" />
                                                Captured {lastCaptureDate && `(${lastCaptureDate})`}
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline">
                                                {cls.enrolledCount > 0 ? `${totalCaptured}/${cls.enrolledCount}` : 'N/A'}
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <Button asChild variant="outline" size="sm">
                                                <Link href={`/admin/dashboard/classes/${cls.id}`}>
                                                    Manage <ArrowRight className="ml-1 h-4 w-4" />
                                                </Link>
                                            </Button>
                                            <DeleteClassButton classId={cls.id} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                         })}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}


function PageSkeleton() {
    return (
        <div className="space-y-8">
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4 mt-2" />
            </div>
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-64 w-full" />
        </div>
    )
}

export default function ClassManagementPage() {
    const [courses, setCourses] = useState<Course[]>([]);
    const [instructors, setInstructors] = useState<UserData[]>([]);
    const [trainingManagers, setTrainingManagers] = useState<UserData[]>([]);
    const [classes, setClasses] = useState<(ClassData & { enrolledCount: number })[]>([]);
    const [allResults, setAllResults] = useState<AllClassResults>({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            try {
                const [fetchedCourses, allUsers, fetchedClasses, fetchedResults] = await Promise.all([
                    getCourses(),
                    getUsers(),
                    getClasses(),
                    getAllClassResults(),
                ]);
                
                setCourses(fetchedCourses);
                setInstructors(allUsers.filter(user => user.roles.includes('employee') && user.isInstructor));
                setTrainingManagers(allUsers.filter(user => user.roles.includes('employee') && user.isTrainingManager));
                setClasses(fetchedClasses);
                setAllResults(fetchedResults);

            } catch (error) {
                console.error("Failed to fetch class management data:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, []);

    if (loading) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-6xl mx-auto">
                    <PageSkeleton />
                </div>
            </div>
        )
    }

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                 <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold font-headline">Class Management</h1>
                        <p className="text-muted-foreground mt-1">
                            Create, view, and manage classes.
                        </p>
                    </div>
                     <Button asChild variant="outline">
                        <Link href="/admin/dashboard/reports/psira-submissions-report">
                            <FileBadge className="mr-2 h-4 w-4" />
                            View PSIRA Submissions
                        </Link>
                    </Button>
                </div>
                
                <AddClassForm courses={courses} instructors={instructors} trainingManagers={trainingManagers} />

                <ClassList classes={classes} allResults={allResults} />
            </div>
        </div>
    );
}

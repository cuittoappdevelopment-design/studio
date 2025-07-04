
'use server';

import AddClassForm from '@/components/admin/add-class-form';
import { getCourses } from '../courses/actions';
import { getUsers } from '../actions';
import { getClasses, type ClassData } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO, isBefore, isAfter, endOfDay } from 'date-fns';
import { Clock, CheckCircle, Users, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import DeleteClassButton from '@/components/admin/delete-class-button';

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

function ClassList({ classes }: { classes: Array<ClassData & { enrolledCount: number }> }) {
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
    
    const sortedClasses = [...classes].sort((a, b) => parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime());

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
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {sortedClasses.map((cls) => {
                            const status = getStatus(cls.startDate, cls.endDate);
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

export default async function ClassManagementPage() {
    const courses = await getCourses();
    const allUsers = await getUsers();
    const instructors = allUsers.filter(user => user.roles.includes('employee') && user.isInstructor);
    const classes = await getClasses();

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Class Management</h1>
                    <p className="text-muted-foreground mt-1">
                        Create, view, and manage classes.
                    </p>
                </div>
                
                <AddClassForm courses={courses} instructors={instructors} />

                <ClassList classes={classes} />
            </div>
        </div>
    );
}

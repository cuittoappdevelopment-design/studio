'use server';

import AddClassForm from '@/components/admin/add-class-form';
import { getCourses } from '../courses/actions';
import { getUsers } from '../actions';
import { getClasses, type ClassData } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';

function formatDuration(cls: ClassData): string {
    const parts = [];
    if (cls.durationWeeks > 0) {
        parts.push(`${cls.durationWeeks} week${cls.durationWeeks > 1 ? 's' : ''}`);
    }
    if (cls.durationDays > 0) {
        parts.push(`${cls.durationDays} day${cls.durationDays > 1 ? 's' : ''}`);
    }
    if (parts.length === 0) {
        return 'N/A';
    }
    
    const dayTypeLabel = cls.dayType === 'working' ? 'Working Days' : 'Consecutive Days';
    return `${parts.join(', ')} (${dayTypeLabel})`;
}

function ClassList({ classes }: { classes: ClassData[] }) {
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
    
    const sortedClasses = [...classes].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());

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
                            <TableHead>Course</TableHead>
                            <TableHead>Class Code</TableHead>
                            <TableHead>Classroom</TableHead>
                            <TableHead>Instructor</TableHead>
                            <TableHead>Start Date</TableHead>
                            <TableHead>End Date</TableHead>
                            <TableHead>Duration</TableHead>
                            <TableHead className="text-center">Capacity</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {sortedClasses.map((cls) => (
                            <TableRow key={cls.id}>
                                <TableCell className="font-medium">{cls.courseName}</TableCell>
                                <TableCell>{cls.classCode}</TableCell>
                                <TableCell>{cls.classroomNumber || 'N/A'}</TableCell>
                                <TableCell>{cls.instructorName}</TableCell>
                                <TableCell>{format(parseISO(cls.startDate), 'PPP')}</TableCell>
                                <TableCell>{format(parseISO(cls.endDate), 'PPP')}</TableCell>
                                <TableCell>{formatDuration(cls)}</TableCell>
                                <TableCell className="text-center">{cls.classCapacity}</TableCell>
                            </TableRow>
                         ))}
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
            <div className="max-w-4xl mx-auto space-y-8">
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

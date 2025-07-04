'use client';

import { useState } from 'react';
import EditClassForm from '@/components/admin/edit-class-form';
import ManageEnrollment from '@/components/admin/manage-enrollment';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Pencil, Users } from 'lucide-react';

import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { UserData } from '@/app/admin/dashboard/actions';

interface ClassManagementViewProps {
    classData: ClassData;
    course: Course;
    allStudents: UserData[];
    allInstructors: UserData[];
    isCompleted: boolean;
}

export default function ClassManagementView({
    classData,
    course,
    allStudents,
    allInstructors,
    isCompleted
}: ClassManagementViewProps) {
    const [view, setView] = useState<'menu' | 'details' | 'enrollment'>('menu');

    if (view === 'details') {
        return (
            <div className="space-y-4">
                <Button variant="outline" onClick={() => setView('menu')}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Menu
                </Button>
                <EditClassForm 
                    classData={classData} 
                    course={course} 
                    instructors={allInstructors} 
                    isCompleted={isCompleted} 
                />
            </div>
        );
    }

    if (view === 'enrollment') {
        return (
            <div className="space-y-4">
                <Button variant="outline" onClick={() => setView('menu')}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Menu
                </Button>
                 <ManageEnrollment 
                    classData={classData} 
                    allStudents={allStudents} 
                    isCompleted={isCompleted} 
                />
            </div>
        );
    }


    return (
        <Card>
            <CardHeader>
                <CardTitle>Management Options</CardTitle>
                <CardDescription>Select an option to manage this class.</CardDescription>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4">
                <Button variant="outline" className="h-20 text-lg" onClick={() => setView('details')}>
                    <Pencil className="mr-4 h-6 w-6" />
                    Manage Class Details
                </Button>
                <Button variant="outline" className="h-20 text-lg" onClick={() => setView('enrollment')}>
                    <Users className="mr-4 h-6 w-6" />
                    Manage Student Enrollment
                </Button>
            </CardContent>
        </Card>
    );
}

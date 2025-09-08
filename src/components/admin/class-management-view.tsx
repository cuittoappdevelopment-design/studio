
'use client';

import { useState } from 'react';
import Link from 'next/link';
import EditClassForm from '@/components/admin/edit-class-form';
import ManageEnrollment from '@/components/admin/manage-enrollment';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Pencil, Users, BookCheck, FileText, UserCheck, Award, FileBadge, ClipboardList, List, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';


import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { PsiraReportPrice } from '@/app/admin/dashboard/psira-prices/actions';

interface ClassManagementViewProps {
    classData: ClassData;
    course: Course;
    allStudents: UserData[];
    allInstructors: UserData[];
    allTrainingManagers: UserData[];
    isCompleted: boolean;
    currentPsiraPrice: PsiraReportPrice | null;
}

export default function ClassManagementView({
    classData,
    course,
    allStudents,
    allInstructors,
    allTrainingManagers,
    isCompleted,
    currentPsiraPrice,
}: ClassManagementViewProps) {
    const [view, setView] = useState<'menu' | 'enrollment'>('menu');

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
                    currentPsiraPrice={currentPsiraPrice}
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
            <CardContent className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" className="h-20 text-lg">
                            <Eye className="mr-4 h-6 w-6" />
                            View / Edit Details
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-3xl">
                        <DialogHeader>
                            <DialogTitle>Class Details</DialogTitle>
                             <DialogDescription>
                                Review and update the class configuration.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="max-h-[70vh] overflow-y-auto p-1">
                             <EditClassForm 
                                classData={classData} 
                                course={course} 
                                instructors={allInstructors} 
                                trainingManagers={allTrainingManagers}
                                isCompleted={isCompleted} 
                            />
                        </div>
                    </DialogContent>
                </Dialog>
                <Button variant="outline" className="h-20 text-lg" onClick={() => setView('enrollment')}>
                    <Users className="mr-4 h-6 w-6" />
                    Manage Student Enrollment
                </Button>
                 <Link
                    href={`/admin/dashboard/classes/${classData.id}/roll-call`}
                    className={cn(
                        buttonVariants({ variant: 'outline' }),
                        'h-20 text-lg'
                    )}
                >
                    <UserCheck className="mr-4 h-6 w-6" />
                    Roll Call
                </Link>
                 <Link
                    href={`/admin/dashboard/classes/${classData.id}/results`}
                    aria-disabled={!isCompleted}
                    tabIndex={!isCompleted ? -1 : undefined}
                    onClick={(e) => {
                        if (!isCompleted) e.preventDefault();
                    }}
                    className={cn(
                        buttonVariants({ variant: 'outline' }),
                        'h-20 text-lg',
                        !isCompleted && 'pointer-events-none opacity-50'
                    )}
                >
                    <BookCheck className="mr-4 h-6 w-6" />
                    Capture Results
                </Link>
                <Link
                    href={`/admin/dashboard/classes/${classData.id}/results-summary`}
                    aria-disabled={!isCompleted}
                    tabIndex={!isCompleted ? -1 : undefined}
                    onClick={(e) => {
                        if (!isCompleted) e.preventDefault();
                    }}
                    className={cn(
                        buttonVariants({ variant: 'outline' }),
                        'h-20 text-lg',
                        !isCompleted && 'pointer-events-none opacity-50'
                    )}
                >
                    <FileText className="mr-4 h-6 w-6" />
                    View Results Summary
                </Link>
                 <Link
                    href={`/admin/dashboard/classes/${classData.id}/roll-sheet`}
                    className={cn(
                        buttonVariants({ variant: 'outline' }),
                        'h-20 text-lg'
                    )}
                >
                    <ClipboardList className="mr-4 h-6 w-6" />
                    Student Roll Sheet
                </Link>
                 <Link
                    href={`/admin/dashboard/classes/${classData.id}/name-list`}
                    className={cn(
                        buttonVariants({ variant: 'outline' }),
                        'h-20 text-lg'
                    )}
                >
                    <List className="mr-4 h-6 w-6" />
                    Student Name List
                </Link>
                <Link
                    href={`/admin/dashboard/classes/${classData.id}/psira-submissions`}
                    aria-disabled={!isCompleted}
                    tabIndex={!isCompleted ? -1 : undefined}
                    onClick={(e) => {
                        if (!isCompleted) e.preventDefault();
                    }}
                    className={cn(
                        buttonVariants({ variant: 'outline' }),
                        'h-20 text-lg',
                        !isCompleted && 'pointer-events-none opacity-50'
                    )}
                >
                    <FileBadge className="mr-4 h-6 w-6" />
                    PSIRA Submissions
                </Link>
                <Link
                    href={`/admin/dashboard/classes/${classData.id}/student-results`}
                    aria-disabled={!isCompleted}
                    tabIndex={!isCompleted ? -1 : undefined}
                    onClick={(e) => {
                        if (!isCompleted) e.preventDefault();
                    }}
                    className={cn(
                        buttonVariants({ variant: 'outline' }),
                        'h-20 text-lg',
                        !isCompleted && 'pointer-events-none opacity-50'
                    )}
                >
                    <UserCheck className="mr-4 h-6 w-6" />
                    Student Statements
                </Link>
                 <Link
                    href={`/admin/dashboard/classes/${classData.id}/certificates`}
                    aria-disabled={!isCompleted}
                    tabIndex={!isCompleted ? -1 : undefined}
                    onClick={(e) => {
                        if (!isCompleted) e.preventDefault();
                    }}
                    className={cn(
                        buttonVariants({ variant: 'outline' }),
                        'h-20 text-lg',
                        !isCompleted && 'pointer-events-none opacity-50'
                    )}
                >
                    <Award className="mr-4 h-6 w-6" />
                    Student Certificates
                </Link>
                <Link
                    href={`/admin/dashboard/classes/${classData.id}/psira-cover-page`}
                    className={cn(
                        buttonVariants({ variant: 'outline' }),
                        'h-20 text-lg'
                    )}
                >
                    <FileBadge className="mr-4 h-6 w-6" />
                    PSIRA Cover Page
                </Link>
            </CardContent>
        </Card>
    );
}

'use server';

import { getUsers } from '../actions';
import { getClasses } from '../classes/actions';
import EnrollmentForm from '@/components/admin/enrollment-form';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { isAfter, parseISO, endOfDay } from 'date-fns';

export default async function BulkEnrollmentPage() {
    const allUsers = await getUsers();
    const students = allUsers.filter(user => user.roles.includes('student'));

    const allClasses = await getClasses();
    // Filter out completed classes
    const availableClasses = allClasses.filter(c => {
        const now = new Date();
        const end = endOfDay(parseISO(c.endDate));
        return !isAfter(now, end);
    });

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/students">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Student Management
                        </Link>
                    </Button>
                </div>
                 <div>
                    <h1 className="text-3xl font-bold font-headline">Bulk Student Enrollment</h1>
                    <p className="text-muted-foreground mt-1">
                        Select a student to enroll them in one or more available classes.
                    </p>
                </div>
                <EnrollmentForm students={students} allAvailableClasses={availableClasses} />
            </div>
        </div>
    );
}



'use client';

import { useState, useEffect } from 'react';
import { getUsers } from '../actions';
import { getClasses, type ClassData } from '../classes/actions';
import { getCoursesWithCurrentPrices } from '../prices/actions';
import EnrollmentForm from '@/components/admin/enrollment-form';
import { Skeleton } from '@/components/ui/skeleton';
import type { UserData } from '../actions';
import { getCurrentPsiraReportPrice, type PsiraReportPrice } from '../psira-prices/actions';
import { isAfter, parseISO, endOfDay } from 'date-fns';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4 mt-2" />
            </div>
            <Skeleton className="h-96 w-full" />
        </div>
    );
}

export type AvailableClass = ClassData & {
    enrolledCount: number;
    price?: number;
    courseCode?: string | null;
};

export default function StudentEnrollmentPage() {
    const [students, setStudents] = useState<UserData[]>([]);
    const [availableClasses, setAvailableClasses] = useState<AvailableClass[]>([]);
    const [currentPsiraPrice, setCurrentPsiraPrice] = useState<PsiraReportPrice | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            try {
                const [allUsers, allClasses, coursesWithPrices, fetchedPsiraPrice] = await Promise.all([
                    getUsers(),
                    getClasses(),
                    getCoursesWithCurrentPrices(),
                    getCurrentPsiraReportPrice()
                ]);

                setStudents(allUsers.filter(user => user.roles.includes('student')));
                setCurrentPsiraPrice(fetchedPsiraPrice);

                const coursesInfoMap = new Map(coursesWithPrices.map(c => [c.id, { price: c.price, courseCode: c.courseCode }]));

                const now = new Date();
                const filteredClasses = allClasses
                    .filter(cls => {
                        const isCompleted = isAfter(now, endOfDay(parseISO(cls.endDate)));
                        return !isCompleted && !cls.isEnrollmentLocked;
                    })
                    .map(c => {
                        const courseInfo = coursesInfoMap.get(c.courseId);
                        return {
                            ...c,
                            price: courseInfo?.price,
                            courseCode: courseInfo?.courseCode,
                        };
                    });
                
                setAvailableClasses(filteredClasses);

            } catch (error) {
                console.error("Failed to fetch enrollment data:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, []);

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                 <div>
                    <h1 className="text-3xl font-bold font-headline">Student Enrollment</h1>
                    <p className="text-muted-foreground mt-1">
                        Select a student to enroll them in one or more available classes.
                    </p>
                </div>
                {loading ? (
                    <PageSkeleton />
                ) : (
                    <EnrollmentForm 
                        students={students} 
                        allAvailableClasses={availableClasses} 
                        currentPsiraPrice={currentPsiraPrice}
                    />
                )}
            </div>
        </div>
    );
}

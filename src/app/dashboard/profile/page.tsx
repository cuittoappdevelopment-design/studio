
'use client';

import { useState, useEffect } from 'react';
import ViewStudentDetails from '@/components/admin/view-student-details';
import { getUserProfileByEmail, getStudentDashboardData } from './actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { Payment } from '@/app/admin/dashboard/finance/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { AllClassResults } from '@/app/admin/dashboard/classes/[id]/results/actions';
import type { CourseWithPrice } from '@/app/admin/dashboard/prices/actions';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, User } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function ProfileSkeleton() {
    return (
        <Card className="max-w-4xl mx-auto">
            <CardHeader>
                <div className="flex items-center gap-4">
                    <Skeleton className="h-16 w-16 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-48" />
                        <Skeleton className="h-5 w-64" />
                    </div>
                </div>
                    <div className="flex flex-wrap gap-2 pt-4">
                    <Skeleton className="h-8 w-24 rounded-full" />
                    </div>
            </CardHeader>
            <CardContent className="space-y-6 pt-2">
                 <Skeleton className="h-px w-full" />
                 <div className="space-y-4">
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-6 w-1/3" />
                 </div>
                 <Skeleton className="h-48 w-full" />
                 <Skeleton className="h-48 w-full" />
            </CardContent>
        </Card>
    )
}

type DashboardData = {
    paymentHistory: Payment[];
    classHistory: ClassData[];
    allResults: AllClassResults;
    coursesWithPrices: CourseWithPrice[];
};

export default function ProfilePage() {
    const [user, setUser] = useState<UserData | null>(null);
    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchUserAndDashboardData = async () => {
            const email = localStorage.getItem('loggedInUserEmail');
            if (!email) {
                setError('Could not identify the logged-in user. Please log in again.');
                setLoading(false);
                return;
            }

            try {
                const profile = await getUserProfileByEmail(email);
                if (!profile) {
                    setError('Could not find a profile for the logged-in user.');
                    setLoading(false);
                    return;
                }
                setUser(profile);
                
                if (profile.roles.includes('student')) {
                    const data = await getStudentDashboardData(profile.id);
                    setDashboardData(data);
                }

            } catch (e) {
                setError('An error occurred while fetching your profile.');
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        fetchUserAndDashboardData();
    }, []);

    return (
        <div className="p-4 md:p-8">
             <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold font-headline">My Profile</h1>
                    <p className="text-muted-foreground mt-1">
                        View your personal information, enrollments, and results.
                    </p>
                </div>
                {loading && <ProfileSkeleton />}
                {error && !loading && (
                     <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {!loading && !error && user && (
                    dashboardData ? (
                        <ViewStudentDetails
                            student={user}
                            paymentHistory={dashboardData.paymentHistory}
                            classHistory={dashboardData.classHistory}
                            allResults={dashboardData.allResults}
                            coursesWithPrices={dashboardData.coursesWithPrices}
                            viewMode="student"
                        />
                    ) : (
                        <Card>
                             <CardHeader>
                                <div className="flex items-center gap-4">
                                    <div className="bg-primary text-primary-foreground rounded-full p-3">
                                        <User className="h-8 w-8" />
                                    </div>
                                    <div>
                                        <h1 className="text-3xl font-bold">{user.name}</h1>
                                        <p className="text-muted-foreground">{user.email}</p>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p>Welcome! This is your user profile. Student-specific information like enrollments and results will appear once you are enrolled in a course.</p>
                            </CardContent>
                        </Card>
                    )
                )}
            </div>
        </div>
    );
}

'use client';

import { useState, useEffect } from 'react';
import ProfileDisplay from '@/components/dashboard/profile-display';
import { getUserProfileByEmail } from './actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function ProfileSkeleton() {
    return (
        <Card className="max-w-2xl mx-auto">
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
            </CardContent>
        </Card>
    )
}


export default function ProfilePage() {
    const [user, setUser] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // This code runs only on the client
        const fetchUser = async () => {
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
                } else {
                    setUser(profile);
                }
            } catch (e) {
                setError('An error occurred while fetching your profile.');
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        fetchUser();
    }, []);

    return (
        <div className="p-4 md:p-8">
             <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold font-headline">My Profile</h1>
                    <p className="text-muted-foreground mt-1">
                        View your personal information and roles.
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
                {!loading && !error && user && <ProfileDisplay user={user} />}
            </div>
        </div>
    );
}

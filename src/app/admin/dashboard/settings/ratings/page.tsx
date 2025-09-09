
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import AddRatingCriterionForm from '@/components/admin/settings/add-rating-criterion-form';
import RatingCriteriaList from '@/components/admin/settings/rating-criteria-list';
import type { MasterRatingCriterion } from './actions';
import { getRatingCriteria } from './actions';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <div className="mb-4">
                <Skeleton className="h-10 w-52" />
            </div>
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4 mt-2" />
            </div>
            <div className="grid md:grid-cols-2 gap-8 items-start">
                <Skeleton className="h-64 w-full" />
                <Skeleton className="h-80 w-full" />
            </div>
        </div>
    );
}

function AccessDeniedCard() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>
                    You do not have the required permissions to view this page. This feature is for administrators only.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground">If you believe you should have access, please contact your system administrator.</p>
            </CardContent>
        </Card>
    );
}

export default function ManageRatingCriteriaPage() {
    const [criteria, setCriteria] = useState<MasterRatingCriterion[]>([]);
    const [loading, setLoading] = useState(true);
    const [role, setRole] = useState<string | null>(null);
    const router = useRouter();

    const fetchCriteria = useCallback(async () => {
        setLoading(true);
        const fetchedCriteria = await getRatingCriteria();
        setCriteria(fetchedCriteria);
        setLoading(false);
    }, []);

    useEffect(() => {
        const userRole = localStorage.getItem('loggedInUserRole');
        setRole(userRole);

        if (userRole === 'admin') {
            fetchCriteria();
        } else {
            setLoading(false);
        }
    }, [fetchCriteria]);

    if (loading) {
        return (
             <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <PageSkeleton />
                </div>
            </div>
        )
    }

    if (role !== 'admin') {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <AccessDeniedCard />
                </div>
            </div>
        );
    }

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
                    <h1 className="text-3xl font-bold font-headline">Rating Criteria Management</h1>
                    <p className="text-muted-foreground mt-1">
                        Create and manage the criteria used for rating students.
                    </p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-8 items-start">
                    <AddRatingCriterionForm onSuccess={fetchCriteria} />
                    <RatingCriteriaList criteria={criteria} onAction={fetchCriteria} />
                </div>
            </div>
        </div>
    );
}

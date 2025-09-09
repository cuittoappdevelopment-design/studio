

'use client';

import { useState, useEffect } from 'react';
import { getRatingCriteria, getAppRatingsGroupedByCriterion } from '@/app/admin/dashboard/settings/ratings/actions';
import type { MasterRatingCriterion } from '@/app/admin/dashboard/settings/ratings/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import BackButton from '@/components/admin/back-button';
import { Progress } from '@/components/ui/progress';

type AggregatedRating = {
    average: number;
    count: number;
}

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-9 w-1/2" />
            <Skeleton className="h-5 w-3/4" />
            <Card>
                <CardHeader>
                    <Skeleton className="h-7 w-1/3" />
                </CardHeader>
                <CardContent className="space-y-6">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}

export default function AppRatingsReportPage() {
    const [criteria, setCriteria] = useState<MasterRatingCriterion[]>([]);
    const [ratings, setRatings] = useState<Record<string, AggregatedRating>>({});
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const [criteriaData, ratingsData] = await Promise.all([
                getRatingCriteria(),
                getAppRatingsGroupedByCriterion()
            ]);
            setCriteria(criteriaData);

            const aggregated: Record<string, AggregatedRating> = {};
            for (const id in ratingsData) {
                aggregated[id] = {
                    average: ratingsData[id].total / ratingsData[id].count,
                    count: ratingsData[id].count
                };
            }
            setRatings(aggregated);
            setLoading(false);
        };
        fetchData();
    }, []);

     if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <PageSkeleton />
            </div>
        );
    }
    
    return (
        <div className="p-4 md:p-8 max-w-4xl mx-auto">
            <div className="mb-4">
                <BackButton />
            </div>
            <div className="mb-8">
                <h1 className="text-3xl font-bold font-headline">App Ratings Report</h1>
                <p className="text-muted-foreground mt-1">
                    Aggregated ratings submitted by users for each criterion.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Average Ratings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    {criteria.length > 0 ? (
                        criteria.map(criterion => {
                            const rating = ratings[criterion.id];
                            const average = rating ? rating.average : 0;
                            const count = rating ? rating.count : 0;
                            const percentage = (average / 5) * 100;

                            return (
                                <div key={criterion.id}>
                                    <div className="flex justify-between items-center mb-1">
                                        <h4 className="font-medium">{criterion.name}</h4>
                                        <div className="flex items-center gap-2 text-sm font-semibold">
                                             <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                                            <span>{average.toFixed(2)}</span>
                                            <span className="text-xs text-muted-foreground">({count} ratings)</span>
                                        </div>
                                    </div>
                                    <Progress value={percentage} />
                                </div>
                            )
                        })
                    ) : (
                        <p className="text-muted-foreground text-center py-8">No rating criteria have been created yet.</p>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}

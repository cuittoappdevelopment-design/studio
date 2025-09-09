
'use client';

import { useState, useEffect, useActionState, useRef } from 'react';
import { getRatingCriteria, saveAppRatings, getRatingsForUser } from '@/app/admin/dashboard/settings/ratings/actions';
import type { MasterRatingCriterion, AppRating } from '@/app/admin/dashboard/settings/ratings/actions';
import { getUserProfileByEmail, type UserData } from '../profile/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Star, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useFormStatus } from 'react-dom';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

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

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Submitting...
        </>
      ) : (
        <>
          <Star className="mr-2 h-4 w-4" />
          Submit Ratings
        </>
      )}
    </Button>
  );
}

const initialState = { message: null, error: null };

export default function RateAppPage() {
    const [criteria, setCriteria] = useState<MasterRatingCriterion[]>([]);
    const [user, setUser] = useState<UserData | null>(null);
    const [ratings, setRatings] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction] = useActionState(saveAppRatings, initialState);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const email = localStorage.getItem('loggedInUserEmail');
            if (email) {
                const [criteriaData, profile] = await Promise.all([
                    getRatingCriteria(),
                    getUserProfileByEmail(email),
                ]);
                
                setCriteria(criteriaData);
                setUser(profile);

                if (profile) {
                    const userRatings = await getRatingsForUser(profile.id);
                    const initialRatings: Record<string, number> = {};
                    userRatings.forEach(r => {
                        initialRatings[r.criterionId] = r.rating;
                    });
                    setRatings(initialRatings);
                }
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    const handleRating = (criterionId: string, rating: number) => {
        setRatings(prev => ({ ...prev, [criterionId]: rating }));
    };

    if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-2xl mx-auto">
                <PageSkeleton />
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8 max-w-2xl mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-bold font-headline">Rate Our App</h1>
                <p className="text-muted-foreground mt-1">
                    We value your feedback! Let us know how we're doing.
                </p>
            </div>
            
            <Card>
                <form action={formAction} ref={formRef}>
                    <input type="hidden" name="userId" value={user?.id || ''} />
                    <CardHeader>
                        <CardTitle>Rating Criteria</CardTitle>
                        <CardDescription>Give a rating from 1 to 5 for each criterion below.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {state?.error && (
                            <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>
                        )}
                        {state?.message && (
                            <Alert variant="default" className="bg-green-50 border-green-200 text-green-800"><CheckCircle className="h-4 w-4" /><AlertTitle>Success</AlertTitle><AlertDescription>{state.message}</AlertDescription></Alert>
                        )}
                        {criteria.map(criterion => (
                            <div key={criterion.id} className="space-y-3">
                                <input type="hidden" name={`rating-${criterion.id}`} value={ratings[criterion.id] || 0} />
                                <Label className="font-semibold">{criterion.name}</Label>
                                {criterion.description && <p className="text-sm text-muted-foreground">{criterion.description}</p>}
                                <div className="flex items-center gap-2">
                                    {[1, 2, 3, 4, 5].map(star => (
                                        <button
                                            key={star}
                                            type="button"
                                            onClick={() => handleRating(criterion.id, star)}
                                            className="focus:outline-none"
                                        >
                                            <Star className={cn("h-7 w-7 transition-colors", (ratings[criterion.id] || 0) >= star ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground/50')} />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </CardContent>
                    <CardFooter>
                        <SubmitButton />
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}

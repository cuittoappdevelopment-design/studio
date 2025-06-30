'use client';

import { useState, useEffect } from 'react';
import { getCompanyDetails, type CompanyDetails } from './actions';
import CompanyDetailsForm from '@/components/admin/company-details-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
             <div className="mb-8">
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4 mt-2" />
            </div>
            <Card>
                <CardHeader>
                    <Skeleton className="h-7 w-1/3" />
                    <Skeleton className="h-4 w-2/3 mt-2" />
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-20 w-full" />
                    </div>
                </CardContent>
            </Card>
        </div>
    )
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

export default function CompanyDetailsPage() {
  const [role, setRole] = useState<string | null>(null);
  const [details, setDetails] = useState<CompanyDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userRole = localStorage.getItem('loggedInUserRole');
    setRole(userRole);
    if (userRole === 'admin') {
      getCompanyDetails().then(d => {
        setDetails(d);
        setLoading(false);
      });
    } else {
        setLoading(false);
    }
  }, []);

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {loading ? (
            <PageSkeleton />
        ) : role !== 'admin' ? (
            <AccessDeniedCard />
        ) : (
            <>
                <div className="mb-8">
                    <h1 className="text-3xl font-bold font-headline">Company Settings</h1>
                    <p className="text-muted-foreground mt-1">
                        Add or update your company's public details.
                    </p>
                </div>
                <CompanyDetailsForm details={details} />
            </>
        )}
      </div>
    </div>
  );
}

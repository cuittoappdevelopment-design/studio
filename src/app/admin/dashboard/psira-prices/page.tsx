
'use client';

import { useState, useEffect } from 'react';
import { getPsiraReportPrices, type PsiraReportPrice } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import AddPsiraPriceForm from '@/components/admin/add-psira-price-form';
import PsiraPriceHistoryList from '@/components/admin/psira-price-history-list';
import { Skeleton } from '@/components/ui/skeleton';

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

export default function ManagePsiraPricesPage() {
    const [prices, setPrices] = useState<PsiraReportPrice[]>([]);
    const [loading, setLoading] = useState(true);
    const [role, setRole] = useState<string | null>(null);

    useEffect(() => {
        const userRole = localStorage.getItem('loggedInUserRole');
        setRole(userRole);

        if (userRole === 'admin') {
            getPsiraReportPrices().then(fetchedPrices => {
                setPrices(fetchedPrices);
                setLoading(false);
            });
        } else {
            setLoading(false);
        }
    }, []);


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
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/courses">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Course Management
                        </Link>
                    </Button>
                </div>
                
                <div>
                    <h1 className="text-3xl font-bold font-headline">PSIRA Course Report Prices</h1>
                    <p className="text-muted-foreground mt-1">
                        View price history and add a new price for PSIRA Course Reports.
                    </p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-8 items-start">
                    <AddPsiraPriceForm />
                    <PsiraPriceHistoryList prices={prices} />
                </div>

            </div>
        </div>
    );
}

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getRefunds } from '../actions';
import type { Refund } from '../actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { ArrowLeft, History } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-40" />
            <Card>
                <CardHeader>
                    <Skeleton className="h-7 w-1/3" />
                    <Skeleton className="h-4 w-2/3" />
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}

export default function RefundHistoryPage() {
    const router = useRouter();
    const [allRefunds, setAllRefunds] = useState<Refund[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getRefunds().then(data => {
            setAllRefunds(data);
            setLoading(false);
        });
    }, []);

    if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-6xl mx-auto">
                <PageSkeleton />
            </div>
        );
    }
    
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><History className="h-6 w-6" />Refund History</CardTitle>
                        <CardDescription>
                            A comprehensive log of all processed student refunds.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Refund Date</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead className="text-right">Credit Balance</TableHead>
                                    <TableHead className="text-right">Amount Refunded</TableHead>
                                    <TableHead>Refunded By</TableHead>
                                    <TableHead>Notes</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {allRefunds.length > 0 ? (
                                    allRefunds.map((refund) => (
                                        <TableRow key={refund.id}>
                                            <TableCell>
                                                <div className="font-medium">{refund.studentName}</div>
                                                <div className="text-xs text-muted-foreground">{refund.studentNumber}</div>
                                            </TableCell>
                                            <TableCell>{format(parseISO(refund.refundDate), 'dd MMM yyyy')}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="capitalize">{refund.refundType}</Badge>
                                            </TableCell>
                                            <TableCell className="text-right font-mono">{refund.creditBalance.toFixed(2)}</TableCell>
                                            <TableCell className="text-right font-mono font-semibold">{refund.refundAmount.toFixed(2)}</TableCell>
                                            <TableCell>{refund.refundedByName}</TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{refund.notes || 'N/A'}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">
                                            No refunds have been processed yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

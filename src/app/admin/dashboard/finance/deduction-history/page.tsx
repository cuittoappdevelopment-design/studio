
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getDeductionPayments, type Payment } from '../actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-44" />
            <Card>
                <CardHeader>
                    <Skeleton className="h-7 w-1/2" />
                    <Skeleton className="h-5 w-3/4 mt-2" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}

export default function DeductionHistoryPage() {
    const router = useRouter();
    const [deductions, setDeductions] = useState<Payment[]>([]);
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        getDeductionPayments().then(data => {
            setDeductions(data);
            setLoading(false);
        });
    }, []);

    const totalDeducted = deductions.reduce((sum, d) => sum + Math.abs(d.amount), 0);

    if (loading) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-6xl mx-auto">
                    <PageSkeleton />
                </div>
            </div>
        );
    }
    
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Finance
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <History className="h-6 w-6" />
                            Deduction History Report
                        </CardTitle>
                        <CardDescription>
                            A log of all deductions applied to student credit balances.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Date Applied</TableHead>
                                    <TableHead>Reason / Notes</TableHead>
                                    <TableHead className="text-right">Amount Deducted</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {deductions.length > 0 ? (
                                    deductions.map((deduction) => (
                                        <TableRow key={deduction.id}>
                                            <TableCell>
                                                 <div className="font-medium">{deduction.studentName}</div>
                                                <div className="text-xs text-muted-foreground">{deduction.studentNumber}</div>
                                            </TableCell>
                                            <TableCell>{format(parseISO(deduction.paymentDate), 'dd MMM yyyy')}</TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{deduction.notes || 'N/A'}</TableCell>
                                            <TableCell className="text-right font-mono font-semibold">
                                                {Math.abs(deduction.amount).toFixed(2)}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center">
                                            No deductions have been applied yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                            <TableFooter>
                                <TableRow>
                                    <TableCell colSpan={3} className="font-bold text-right">Total Deducted</TableCell>
                                    <TableCell className="text-right font-bold font-mono text-base">{totalDeducted.toFixed(2)}</TableCell>
                                </TableRow>
                            </TableFooter>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}


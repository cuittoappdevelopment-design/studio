

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAccountsPayable, type Payable } from '@/app/admin/dashboard/finance/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { FileBadge } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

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

export default function AccountsPayableReportPage() {
    const router = useRouter();
    const [allPayables, setAllPayables] = useState<Payable[]>([]);
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        getAccountsPayable().then(data => {
            setAllPayables(data);
            setLoading(false);
        });
    }, []);

    const totalAmount = allPayables.reduce((sum, sub) => sum + sub.amount, 0);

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
                    <Button variant="outline" onClick={() => router.push('/admin/dashboard/finance')}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Finance
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileBadge className="h-6 w-6" />
                            Accounts Payable Report
                        </CardTitle>
                        <CardDescription>
                            A comprehensive log of all student liabilities generated upon enrollment.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Course</TableHead>
                                    <TableHead>Liability Type</TableHead>
                                    <TableHead>Date Generated</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {allPayables.length > 0 ? (
                                    allPayables.map((payable) => (
                                        <TableRow key={payable.id}>
                                            <TableCell>
                                                 <div className="font-medium">{payable.studentName}</div>
                                                <div className="text-xs text-muted-foreground">{payable.studentNumber}</div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="font-medium">{payable.courseName}</div>
                                                <div className="text-xs text-muted-foreground">{payable.classCode}</div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={payable.type === 'PSIRA Fee' ? 'secondary' : 'outline'}>{payable.type}</Badge>
                                            </TableCell>
                                            <TableCell>{format(parseISO(payable.dateGenerated), 'dd MMM yyyy, HH:mm')}</TableCell>
                                            <TableCell className="text-right font-mono font-semibold">{payable.amount.toFixed(2)}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">
                                            No payables have been recorded yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                            <TableFooter>
                                <TableRow>
                                    <TableCell colSpan={4} className="font-bold text-right">Total Payable</TableCell>
                                    <TableCell className="text-right font-bold font-mono text-base">{totalAmount.toFixed(2)}</TableCell>
                                </TableRow>
                            </TableFooter>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

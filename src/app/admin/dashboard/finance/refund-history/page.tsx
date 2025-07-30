
'use server';

import { getRefunds } from '../actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { ArrowLeft, History } from 'lucide-react';
import Link from 'next/link';

export default async function RefundHistoryPage() {
    const allRefunds = await getRefunds();

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/finance">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Finance Management
                        </Link>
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
                                    <TableHead className="text-right">Credit Balance</TableHead>
                                    <TableHead className="text-right">Deducted ({allRefunds[0]?.deductionPercentage || 0}%)</TableHead>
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
                                            <TableCell className="text-right font-mono">{refund.creditBalance.toFixed(2)}</TableCell>
                                            <TableCell className="text-right font-mono text-destructive">{refund.deductionAmount.toFixed(2)}</TableCell>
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

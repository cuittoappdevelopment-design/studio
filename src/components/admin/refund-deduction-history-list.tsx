
'use client';

import type { RefundDeduction } from '@/app/admin/dashboard/settings/refund-deductions/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Clock, CheckCircle, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function RefundDeductionHistoryList({ deductions }: { deductions: RefundDeduction[] }) {

    if (deductions.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Deduction History</CardTitle>
                    <CardDescription>A record of all refund deductions.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-12 text-muted-foreground">
                        <p>No deductions have been set yet.</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    let hasFoundActive = false;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Deduction History</CardTitle>
                <CardDescription>A record of all deductions, sorted by most recent.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Percentage</TableHead>
                            <TableHead>Minimum Amount</TableHead>
                            <TableHead>Effective From</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {deductions.map((deduction) => {
                            const validFromDate = parseISO(deduction.validFrom);
                            const now = new Date();
                            const isActive = validFromDate <= now && !hasFoundActive;
                            
                            if (isActive) {
                                hasFoundActive = true;
                            }

                            return (
                                <TableRow key={deduction.id} className={isActive ? 'bg-secondary' : ''}>
                                    <TableCell className="font-mono font-semibold">
                                        {deduction.percentage}%
                                    </TableCell>
                                     <TableCell className="font-mono font-semibold">
                                        R {(deduction.minimumAmount || 0).toFixed(2)}
                                    </TableCell>
                                    <TableCell>
                                        {format(validFromDate, 'dd MMM yyyy')}
                                    </TableCell>
                                    <TableCell>
                                        {isActive ? (
                                            <Badge>
                                                <CheckCircle className="mr-2 h-4 w-4" />
                                                Active
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline">
                                                <Clock className="mr-2 h-4 w-4" />
                                                {validFromDate <= now ? 'Archived' : 'Upcoming'}
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button asChild variant="outline" size="icon">
                                            <Link href={`/admin/dashboard/settings/refund-deductions/edit/${deduction.id}`}>
                                                <Pencil className="h-4 w-4" />
                                                <span className="sr-only">Edit Deduction</span>
                                            </Link>
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            )
                         })}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}



'use server';

import type { Payment, AllocatedCourse } from '@/app/admin/dashboard/finance/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Badge } from '../ui/badge';

interface AllocationHistoryListProps {
    title: string;
    description: string;
    icon: React.ReactNode;
    payments: Payment[];
    emptyMessage: string;
}

type AllocationRecord = AllocatedCourse & {
    payment: Payment;
}

export default async function AllocationHistoryList({ 
    title, 
    description,
    icon,
    payments,
    emptyMessage
}: AllocationHistoryListProps) {
    
    const allAllocations: AllocationRecord[] = payments.flatMap(payment => 
        (payment.courses || []).map(course => ({
            ...course,
            payment,
        }))
    ).sort((a, b) => {
        const dateA = a.payment.allocatedAt ? new Date(a.payment.allocatedAt) : new Date(0);
        const dateB = b.payment.allocatedAt ? new Date(b.payment.allocatedAt) : new Date(0);
        return dateB.getTime() - dateA.getTime();
    });


    if (allAllocations.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">{icon}{title}</CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-12 text-muted-foreground">
                        <p>{emptyMessage}</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">{icon}{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Item</TableHead>
                            <TableHead>Student</TableHead>
                            <TableHead className="text-right">Full Price</TableHead>
                            <TableHead className="text-right">Amount Allocated</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Codes</TableHead>
                            <TableHead className="text-right">Balance</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {allAllocations.map((allocation, index) => {
                            const courseBalance = (allocation.coursePrice ?? 0) - allocation.allocatedAmount;
                            // Use Math.round to handle potential floating point inaccuracies
                            const balance = Math.round(courseBalance * 100) / 100;

                            return (
                                <TableRow key={allocation.allocationId || `${allocation.payment.id}-${allocation.courseId}-${index}`}>
                                    <TableCell className="font-medium">
                                        {allocation.courseName}
                                        {allocation.isPsiraFee && <Badge variant="secondary" className="ml-2">PSIRA Fee</Badge>}
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-medium">{allocation.payment.studentNumber}</div>
                                    </TableCell>
                                    <TableCell className="text-right font-mono">
                                        {(allocation.coursePrice ?? 0).toFixed(2)}
                                    </TableCell>
                                    <TableCell className="text-right font-mono">
                                        {allocation.allocatedAmount.toFixed(2)}
                                    </TableCell>
                                    <TableCell>
                                        {allocation.payment.allocatedAt ? format(parseISO(allocation.payment.allocatedAt), 'dd MMM yyyy') : 'N/A'}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs">
                                        <div title="Allocation Code">ALC: {allocation.allocationId ?? 'N/A'}</div>
                                        <div title="Payment Code">PMT: {allocation.payment.paymentNumber ?? 'N/A'}</div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <span className={cn('font-mono', 
                                            balance > 0 && 'text-destructive',
                                            balance === 0 && 'text-green-600 font-semibold'
                                        )}>
                                            {balance.toFixed(2)}
                                        </span>
                                    </TableCell>
                                </TableRow>
                            );
                         })}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

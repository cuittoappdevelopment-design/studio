
'use server';

import type { Payment, AllocatedCourse } from '@/app/admin/dashboard/finance/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import DeleteAllocationButton from './delete-allocation-button';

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
                            <TableHead>Course</TableHead>
                            <TableHead>Student Number</TableHead>
                            <TableHead className="text-right">Course Price</TableHead>
                            <TableHead className="text-right">Amount Allocated</TableHead>
                            <TableHead>Allocation Date</TableHead>
                            <TableHead>Allocation Code</TableHead>
                            <TableHead>Payment Code</TableHead>
                            <TableHead className="text-right">Course Balance</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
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
                                    <TableCell className="font-mono">
                                        {allocation.allocationId ?? 'N/A'}
                                    </TableCell>
                                    <TableCell className="font-mono">
                                        {allocation.payment.paymentNumber ?? 'N/A'}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <span className={cn('font-mono', 
                                            balance > 0 && 'text-destructive',
                                            balance === 0 && 'text-green-600 font-semibold'
                                        )}>
                                            {balance.toFixed(2)}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <DeleteAllocationButton 
                                            paymentId={allocation.payment.id} 
                                            allocationId={allocation.allocationId} 
                                            courseName={allocation.courseName} 
                                        />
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

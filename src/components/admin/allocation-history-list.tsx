'use server';

import type { Payment, AllocatedCourse } from '@/app/admin/dashboard/finance/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';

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
                            <TableHead>Student</TableHead>
                            <TableHead className="text-right">Amount Allocated</TableHead>
                            <TableHead>Allocation Date</TableHead>
                            <TableHead>Payment Reference</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {allAllocations.map((allocation, index) => (
                            <TableRow key={`${allocation.payment.id}-${allocation.courseId}-${index}`}>
                                <TableCell className="font-medium">
                                    {allocation.courseName}
                                </TableCell>
                                <TableCell>
                                    <div className="font-medium">{allocation.payment.studentName}</div>
                                    <div className="text-sm text-muted-foreground">{allocation.payment.studentNumber}</div>
                                </TableCell>
                                <TableCell className="text-right font-mono">
                                    {allocation.allocatedAmount.toFixed(2)}
                                </TableCell>
                                <TableCell>
                                    {allocation.payment.allocatedAt ? format(parseISO(allocation.payment.allocatedAt), 'dd MMM yyyy') : 'N/A'}
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col gap-1">
                                      <span className="text-xs text-muted-foreground">Bank: {allocation.payment.bankReference}</span>
                                      <span className="text-xs text-muted-foreground">Company: {allocation.payment.companyReference}</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                         ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

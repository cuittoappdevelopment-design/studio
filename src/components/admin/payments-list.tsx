'use server';

import type { Payment } from '@/app/admin/dashboard/finance/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '../ui/button';
import { ArrowRight } from 'lucide-react';

function getMethodBadgeVariant(method: string) {
    switch (method) {
        case 'Card':
            return 'default';
        case 'Bank Transfer':
            return 'secondary';
        case 'Cash':
        case 'Other':
            return 'outline';
        default:
            return 'outline';
    }
}

interface PaymentsListProps {
    title: string;
    description: string;
    icon: React.ReactNode;
    payments: Payment[];
    showAllocateButton: boolean;
    emptyMessage: string;
}

export default async function PaymentsList({ 
    title, 
    description,
    icon,
    payments,
    showAllocateButton,
    emptyMessage
}: PaymentsListProps) {
    if (payments.length === 0) {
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
                            <TableHead>Student</TableHead>
                            <TableHead>Allocated Courses</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Method</TableHead>
                            {showAllocateButton && <TableHead className="text-right">Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {payments.map((payment) => (
                            <TableRow key={payment.id}>
                                <TableCell>
                                    <div className="font-medium">{payment.studentName}</div>
                                    <div className="text-sm text-muted-foreground">{payment.studentNumber}</div>
                                </TableCell>
                                <TableCell>
                                    {payment.courses && payment.courses.length > 0 ? (
                                        <div className="flex flex-col gap-1.5">
                                            {payment.courses.map(course => (
                                                <div key={course.courseId} className="flex items-center justify-between text-xs p-1 bg-muted rounded-sm gap-2">
                                                    <span className="truncate" title={course.courseName}>{course.courseName}</span>
                                                    <span className="font-mono font-semibold">{course.allocatedAmount.toFixed(2)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="text-xs text-muted-foreground">N/A</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {format(parseISO(payment.paymentDate), 'dd MMM yyyy')}
                                </TableCell>
                                <TableCell className="text-right font-mono">
                                    {payment.amount.toFixed(2)}
                                </TableCell>
                                <TableCell>
                                     {payment.allocated ? (
                                        <Badge variant="default" className="bg-green-100 text-green-800">
                                            Allocated
                                            {payment.allocatedAt && (
                                                <span className="ml-1.5 font-normal opacity-80">
                                                    on {format(parseISO(payment.allocatedAt), 'dd MMM yy')}
                                                </span>
                                            )}
                                        </Badge>
                                    ) : (
                                        <Badge variant="secondary">Pending</Badge>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <Badge variant={getMethodBadgeVariant(payment.paymentMethod)}>{payment.paymentMethod}</Badge>
                                </TableCell>
                                {showAllocateButton && (
                                    <TableCell className="text-right">
                                        {!payment.allocated && (
                                            <Button asChild variant="outline" size="sm">
                                                <Link href={`/admin/dashboard/finance/allocate/${payment.id}`}>
                                                    Allocate <ArrowRight className="ml-1 h-4 w-4" />
                                                </Link>
                                            </Button>
                                        )}
                                    </TableCell>
                                )}
                            </TableRow>
                         ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

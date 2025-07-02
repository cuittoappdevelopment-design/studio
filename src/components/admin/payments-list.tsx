'use server';

import type { Payment } from '@/app/admin/dashboard/finance/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';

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

export default async function PaymentsList({ payments }: { payments: Payment[] }) {
    if (payments.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Payment History</CardTitle>
                    <CardDescription>A list of all recorded payments.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-12 text-muted-foreground">
                        <p>No payments have been recorded yet.</p>
                        <p>Use the form above to log the first one.</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Payment History</CardTitle>
                <CardDescription>A list of all recorded payments.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Courses</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead className="text-center">Method</TableHead>
                            <TableHead>Notes</TableHead>
                            <TableHead>Bank Ref</TableHead>
                            <TableHead>Company Ref</TableHead>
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
                                        <div className="flex flex-wrap gap-1">
                                            {payment.courses.map(course => (
                                                <Badge key={course.courseId} variant="outline">{course.courseName}</Badge>
                                            ))}
                                        </div>
                                    ) : (
                                        'N/A'
                                    )}
                                </TableCell>
                                <TableCell>
                                    {format(parseISO(payment.paymentDate), 'dd MMM yyyy')}
                                </TableCell>
                                <TableCell className="text-right font-mono">
                                    ${payment.amount.toFixed(2)}
                                </TableCell>
                                <TableCell className="text-center">
                                    <Badge variant={getMethodBadgeVariant(payment.paymentMethod)}>{payment.paymentMethod}</Badge>
                                </TableCell>
                                <TableCell>
                                    {payment.notes || 'N/A'}
                                </TableCell>
                                <TableCell>
                                    {payment.bankReference || 'N/A'}
                                </TableCell>
                                <TableCell>
                                    {payment.companyReference || 'N/A'}
                                </TableCell>
                            </TableRow>
                         ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

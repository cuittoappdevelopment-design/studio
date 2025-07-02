
'use server';

import type { Payment } from '@/app/admin/dashboard/finance/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '../ui/button';
import { ArrowRight, Pencil, Eye } from 'lucide-react';
import DeletePaymentButton from './delete-payment-button';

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

interface PaymentHistoryListProps {
    title: string;
    description: string;
    icon: React.ReactNode;
    payments: Payment[];
}

export default async function PaymentHistoryList({ 
    title, 
    description,
    icon,
    payments
}: PaymentHistoryListProps) {
    if (payments.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">{icon}{title}</CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-12 text-muted-foreground">
                        <p>No payments have been recorded yet.</p>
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
                            <TableHead>Student Number</TableHead>
                            <TableHead>Payment Code</TableHead>
                            <TableHead>References</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Method</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {payments.map((payment) => (
                            <TableRow key={payment.id}>
                                <TableCell>
                                    <div className="font-medium">{payment.studentNumber}</div>
                                </TableCell>
                                <TableCell className="font-mono">
                                    {payment.paymentNumber ?? 'N/A'}
                                </TableCell>
                                <TableCell>
                                    <div className="text-xs text-muted-foreground">Bank: {payment.bankReference}</div>
                                    <div className="text-xs text-muted-foreground">Company: {payment.companyReference}</div>
                                </TableCell>
                                <TableCell>
                                    {format(parseISO(payment.paymentDate), 'dd MMM yyyy')}
                                </TableCell>
                                 <TableCell>
                                    <Badge variant={getMethodBadgeVariant(payment.paymentMethod)}>{payment.paymentMethod}</Badge>
                                </TableCell>
                                <TableCell className="text-right font-mono">
                                    {payment.amount.toFixed(2)}
                                </TableCell>
                                <TableCell>
                                     {payment.allocated ? (
                                        <Badge variant="default" className="bg-green-100 text-green-800">
                                            Allocated {payment.allocatedAt ? `on ${format(parseISO(payment.allocatedAt), 'dd/MM/yy')}` : ''}
                                        </Badge>
                                    ) : (
                                        <Badge variant="secondary">Pending</Badge>
                                    )}
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        
                                        <Button asChild variant="outline" size="sm">
                                            <Link href={`/admin/dashboard/finance/allocate/${payment.id}`}>
                                                {payment.allocated ? (
                                                    <><Eye className="mr-1 h-4 w-4" /> View</>
                                                ) : (
                                                    <><ArrowRight className="mr-1 h-4 w-4" /> Allocate</>
                                                )}
                                            </Link>
                                        </Button>
                                        
                                        {payment.allocated ? (
                                            <Button variant="outline" size="sm" disabled>
                                                <Pencil className="mr-1 h-4 w-4" /> Edit
                                            </Button>
                                        ) : (
                                            <Button asChild variant="outline" size="sm">
                                                <Link href={`/admin/dashboard/finance/${payment.id}/edit`}>
                                                    <Pencil className="mr-1 h-4 w-4" /> Edit
                                                </Link>
                                            </Button>
                                        )}
                                        
                                        <DeletePaymentButton paymentId={payment.id} disabled={payment.allocated} />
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

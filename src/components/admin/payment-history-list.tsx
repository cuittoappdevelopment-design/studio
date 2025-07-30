
'use client';

import { useState, useEffect } from 'react';
import type { Payment } from '@/app/admin/dashboard/finance/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '../ui/button';
import { ArrowRight, Eye, Pencil } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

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

function FormattedDate({ dateString }: { dateString: string }) {
    const [formattedDate, setFormattedDate] = useState('');

    useEffect(() => {
        if (dateString) {
            setFormattedDate(format(parseISO(dateString), 'dd/MM/yy'));
        }
    }, [dateString]);

    return <>{formattedDate}</>;
}

export default function PaymentHistoryList({ 
    title, 
    description,
    icon,
    payments
}: PaymentHistoryListProps) {
    const [isSheetViewVisible, setIsSheetViewVisible] = useState(false);
    const [viewingSheetUri, setViewingSheetUri] = useState<string | null>(null);
    const [zoomLevel, setZoomLevel] = useState([1]);

    const handleViewSheetClick = (imageUri: string) => {
        setViewingSheetUri(imageUri);
        setZoomLevel([1]);
        setIsSheetViewVisible(true);
    };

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
        <>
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
                            <TableHead>Payment Date</TableHead>
                            <TableHead>Recorded Date</TableHead>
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
                                    {payment.createdAt ? format(parseISO(payment.createdAt), 'dd MMM yyyy') : 'N/A'}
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
                                            Allocated {payment.allocatedAt ? <>on <FormattedDate dateString={payment.allocatedAt} /></> : ''}
                                        </Badge>
                                    ) : (
                                        <Badge variant="secondary">Pending</Badge>
                                    )}
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        {payment.paymentSlipDataUri && (
                                            <Button variant="outline" size="icon" onClick={() => handleViewSheetClick(payment.paymentSlipDataUri!)}>
                                                <Eye className="h-4 w-4" />
                                                <span className="sr-only">View Payment Slip</span>
                                            </Button>
                                        )}
                                        <Button asChild variant="outline" size="sm">
                                            {payment.allocated ? (
                                                <Link href={`/admin/dashboard/finance/allocate/${payment.id}/view`}>
                                                    <Eye className="mr-1 h-4 w-4" /> View
                                                </Link>
                                            ) : (
                                                <Link href={`/admin/dashboard/finance/allocate/${payment.id}`}>
                                                    <ArrowRight className="mr-1 h-4 w-4" /> Allocate
                                                </Link>
                                            )}
                                        </Button>
                                        
                                        <Button asChild variant="outline" size="sm">
                                            <Link href={`/admin/dashboard/finance/${payment.id}/edit`}>
                                                <Pencil className="mr-1 h-4 w-4" /> Edit
                                            </Link>
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                         ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>

        <Dialog open={isSheetViewVisible} onOpenChange={setIsSheetViewVisible}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Payment Slip</DialogTitle>
                    <DialogDescription>
                        Review the payment slip. Use the slider to zoom.
                    </DialogDescription>
                </DialogHeader>
                <div className="p-4 border rounded-md w-full h-96 overflow-auto bg-muted">
                    <img src={viewingSheetUri || ''} alt="Payment Slip" className="transition-transform duration-200 origin-top-left" style={{ transform: `scale(${zoomLevel[0]})` }} />
                </div>
                <DialogFooter className="sm:justify-start">
                    <div className="flex items-center gap-4 w-full">
                        <Label>Zoom</Label>
                        <Slider defaultValue={[1]} value={zoomLevel} onValueChange={setZoomLevel} min={0.5} max={3} step={0.1} />
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        </>
    );
}

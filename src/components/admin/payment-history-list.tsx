
'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import type { Payment } from '@/app/admin/dashboard/finance/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '../ui/button';
import { ArrowRight, Eye, Pencil, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';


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
    initialPage?: number;
    initialItemsPerPage?: number;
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
    payments,
    initialPage = 1,
    initialItemsPerPage = 10,
}: PaymentHistoryListProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [isSheetViewVisible, setIsSheetViewVisible] = useState(false);
    const [viewingSheetUri, setViewingSheetUri] = useState<string | null>(null);
    const [zoomLevel, setZoomLevel] = useState([1]);
    
    // Pagination state
    const [currentPage, setCurrentPage] = useState(initialPage);
    const [itemsPerPage, setItemsPerPage] = useState(initialItemsPerPage);
    const totalPages = Math.ceil(payments.length / itemsPerPage);
    const paginatedPayments = payments.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const createQueryString = (paramsToUpdate: { [key: string]: string | number }) => {
        const params = new URLSearchParams(searchParams);
        for (const [key, value] of Object.entries(paramsToUpdate)) {
            params.set(key, String(value));
        }
        return params.toString();
    };

    useEffect(() => {
        setCurrentPage(1);
    }, [itemsPerPage, payments]);

    const handleViewSheetClick = (imageUri: string) => {
        setViewingSheetUri(imageUri);
        setZoomLevel([1]);
        setIsSheetViewVisible(true);
    };

    return (
        <>
        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="flex items-center gap-2">{icon}{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Payment Code</TableHead>
                            <TableHead>References</TableHead>
                            <TableHead>Payment Date</TableHead>
                            <TableHead>Method</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {paginatedPayments.length > 0 ? paginatedPayments.map((payment) => (
                            <TableRow key={payment.id}>
                                <TableCell>
                                    <div className="font-medium">{payment.studentName}</div>
                                    <div className="text-xs text-muted-foreground">{payment.studentNumber}</div>
                                </TableCell>
                                <TableCell className="font-mono">
                                    {payment.paymentNumber ?? 'N/A'}
                                </TableCell>
                                <TableCell>
                                    <div className="text-xs text-muted-foreground">Bank: {payment.bankReference}</div>
                                    <div className="text-xs text-muted-foreground">Comp: {payment.companyReference}</div>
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
                         )) : (
                            <TableRow>
                                <TableCell colSpan={8} className="h-24 text-center">
                                    No payments match your criteria.
                                </TableCell>
                            </TableRow>
                         )}
                    </TableBody>
                </Table>
                <div className="flex items-center justify-between p-4 border-t">
                    <div className="text-sm text-muted-foreground">
                        Showing {paginatedPayments.length} of {payments.length} results.
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                           <Label htmlFor="items-per-page" className="text-sm">Rows per page:</Label>
                            <Select value={String(itemsPerPage)} onValueChange={(value) => setItemsPerPage(Number(value))}>
                                <SelectTrigger id="items-per-page" className="w-20">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="10">10</SelectItem>
                                    <SelectItem value="25">25</SelectItem>
                                    <SelectItem value="50">50</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="text-sm text-muted-foreground">
                            Page {currentPage} of {totalPages}
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                             <Button
                                variant="outline"
                                size="icon"
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>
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

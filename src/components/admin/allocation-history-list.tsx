
'use client';

import { useState, useEffect } from 'react';
import type { Payment, AllocatedCourse } from '@/app/admin/dashboard/finance/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

interface AllocationHistoryListProps {
    title: string;
    description: string;
    icon: React.ReactNode;
    payments: Payment[];
    emptyMessage: string;
    children?: React.ReactNode;
}

type AllocationRecord = AllocatedCourse & {
    payment: Payment;
}

export default function AllocationHistoryList({ 
    title, 
    description,
    icon,
    payments,
    emptyMessage,
    children
}: AllocationHistoryListProps) {
    
    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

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

    const totalPages = Math.ceil(allAllocations.length / itemsPerPage);
    const paginatedAllocations = allAllocations.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    useEffect(() => {
        setCurrentPage(1);
    }, [itemsPerPage, payments]);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">{icon}{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
                 <div className="pt-4">
                    {children}
                </div>
            </CardHeader>
            <CardContent>
                {allAllocations.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                        <p>{emptyMessage}</p>
                    </div>
                ) : (
                    <>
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
                                {paginatedAllocations.map((allocation, index) => {
                                    const courseBalance = (allocation.coursePrice ?? 0) - allocation.allocatedAmount;
                                    const balance = Math.round(courseBalance * 100) / 100;

                                    return (
                                        <TableRow key={allocation.allocationId || `${allocation.payment.id}-${allocation.courseId}-${index}`}>
                                            <TableCell className="font-medium">
                                                {allocation.courseName}
                                                {allocation.isPsiraFee && <Badge variant="secondary" className="ml-2">PSIRA Fee</Badge>}
                                            </TableCell>
                                            <TableCell>
                                                <div className="font-medium">{allocation.payment.studentName}</div>
                                                <div className="text-xs text-muted-foreground">{allocation.payment.studentNumber}</div>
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
                         <div className="flex items-center justify-between p-4 border-t">
                            <div className="text-sm text-muted-foreground">
                                Showing {paginatedAllocations.length} of {allAllocations.length} results.
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                <Label htmlFor="items-per-page-alloc" className="text-sm">Rows per page:</Label>
                                    <Select value={String(itemsPerPage)} onValueChange={(value) => setItemsPerPage(Number(value))}>
                                        <SelectTrigger id="items-per-page-alloc" className="w-20">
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
                    </>
                )}
            </CardContent>
        </Card>
    );
}

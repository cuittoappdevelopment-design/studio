
'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getPsiraFeePayments, type Payment, type AllocatedCourse } from '../actions';
import BackButton from '@/components/admin/back-button';
import { FileBadge, Search } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

type PsiraAllocation = AllocatedCourse & {
  payment: Payment;
}

function PsiraFeeHistoryContent() {
    const searchParams = useSearchParams();
    const [allPsiraPayments, setAllPsiraPayments] = useState<Payment[]>([]);
    const [loading, setLoading] = useState(true);

    const searchTerm = searchParams.get('search') || '';
    const itemsPerPage = Number(searchParams.get('per_page')) || 10;
    const currentPage = Number(searchParams.get('page')) || 1;

    useEffect(() => {
        getPsiraFeePayments().then(data => {
            setAllPsiraPayments(data);
            setLoading(false);
        });
    }, []);

    const psiraAllocations: PsiraAllocation[] = useMemo(() => {
        return allPsiraPayments
            .flatMap(payment =>
                (payment.courses || [])
                    .filter(course => course.isPsiraFee)
                    .map(course => ({ ...course, payment }))
            )
            .filter(allocation => {
                if (!searchTerm.trim()) return true;
                const lowerCaseSearchTerm = searchTerm.toLowerCase();
                return (
                    allocation.payment.studentName.toLowerCase().includes(lowerCaseSearchTerm) ||
                    (allocation.payment.studentNumber && allocation.payment.studentNumber.toLowerCase().includes(lowerCaseSearchTerm))
                );
            });
    }, [allPsiraPayments, searchTerm]);

    const totalPsiraFeesCollected = psiraAllocations.reduce((sum, alloc) => sum + alloc.allocatedAmount, 0);

    const totalPages = Math.ceil(psiraAllocations.length / itemsPerPage);
    const paginatedAllocations = psiraAllocations.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-6xl mx-auto">
                <PageSkeleton />
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto space-y-8">
            <div className="mb-4">
                <BackButton />
            </div>
            
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileBadge className="h-6 w-6" />
                        PSIRA Fee History
                    </CardTitle>
                    <CardDescription>
                        A log of all collected PSIRA report fees.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>For Course</TableHead>
                                <TableHead>Allocation Date</TableHead>
                                <TableHead>Payment Code</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedAllocations.length > 0 ? (
                                paginatedAllocations.map((alloc) => (
                                    <TableRow key={alloc.allocationId}>
                                        <TableCell>
                                            <div className="font-medium">{alloc.payment.studentName}</div>
                                            <div className="text-xs text-muted-foreground">{alloc.payment.studentNumber}</div>
                                        </TableCell>
                                        <TableCell>{alloc.courseName.replace('PSIRA Course Report Fee for ', '')}</TableCell>
                                        <TableCell>{alloc.payment.allocatedAt ? format(parseISO(alloc.payment.allocatedAt), 'dd MMM yyyy') : 'N/A'}</TableCell>
                                        <TableCell className="font-mono">{alloc.payment.paymentNumber ?? 'N/A'}</TableCell>
                                        <TableCell className="text-right font-mono font-semibold">
                                            {alloc.allocatedAmount.toFixed(2)}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No PSIRA fee payments found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                         <TableFooter>
                            <TableRow>
                                <TableCell colSpan={4} className="font-bold text-right">Total PSIRA Fees Collected</TableCell>
                                <TableCell className="text-right font-bold font-mono text-base">
                                    {totalPsiraFeesCollected.toFixed(2)}
                                </TableCell>
                            </TableRow>
                        </TableFooter>
                    </Table>
                </CardContent>
             </Card>
        </div>
    );
}

export default function PsiraFeeHistoryPage() {
    return (
        <div className="p-4 md:p-8">
            <Suspense fallback={<PageSkeleton />}>
                <PsiraFeeHistoryContent />
            </Suspense>
        </div>
    );
}


'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getPsiraFeesPayableHistory, type PsiraFeePayable } from '../actions';
import BackButton from '@/components/admin/back-button';
import { FileBadge } from 'lucide-react';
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

function PsiraFeesPayableHistoryContent() {
    const searchParams = useSearchParams();
    const [allPayable, setAllPayable] = useState<PsiraFeePayable[]>([]);
    const [loading, setLoading] = useState(true);

    const itemsPerPage = Number(searchParams.get('per_page')) || 10;
    const currentPage = Number(searchParams.get('page')) || 1;

    useEffect(() => {
        getPsiraFeesPayableHistory().then(data => {
            setAllPayable(data);
            setLoading(false);
        });
    }, []);

    const totalPsiraFeesPayable = allPayable.reduce((sum, item) => sum + item.feeAmount, 0);

    const totalPages = Math.ceil(allPayable.length / itemsPerPage);
    const paginatedItems = allPayable.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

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
                        PSIRA Fees Payable History
                    </CardTitle>
                    <CardDescription>
                        A log of all PSIRA report fees that have become payable upon student enrollment.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>Course</TableHead>
                                <TableHead>Enrollment Date</TableHead>
                                <TableHead className="text-right">Fee Amount</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedItems.length > 0 ? (
                                paginatedItems.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell>
                                            <div className="font-medium">{item.studentName}</div>
                                            <div className="text-xs text-muted-foreground">{item.studentNumber}</div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-medium">{item.courseName}</div>
                                            <div className="text-xs text-muted-foreground">{item.classCode}</div>
                                        </TableCell>
                                        <TableCell>{item.enrolledAt ? format(parseISO(item.enrolledAt), 'dd MMM yyyy') : 'N/A'}</TableCell>
                                        <TableCell className="text-right font-mono font-semibold">
                                            {item.feeAmount.toFixed(2)}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        No payable PSIRA fees found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                         <TableFooter>
                            <TableRow>
                                <TableCell colSpan={3} className="font-bold text-right">Total PSIRA Fees Payable</TableCell>
                                <TableCell className="text-right font-bold font-mono text-base">
                                    {totalPsiraFeesPayable.toFixed(2)}
                                </TableCell>
                            </TableRow>
                        </TableFooter>
                    </Table>
                </CardContent>
             </Card>
        </div>
    );
}

export default function PsiraFeesPayableHistoryPage() {
    return (
        <div className="p-4 md:p-8">
            <Suspense fallback={<PageSkeleton />}>
                <PsiraFeesPayableHistoryContent />
            </Suspense>
        </div>
    );
}

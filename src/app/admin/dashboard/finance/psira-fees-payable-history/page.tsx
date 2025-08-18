
'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getPsiraFeesPayableHistory } from '../actions';
import type { PsiraFeePayable } from '../actions';
import BackButton from '@/components/admin/back-button';
import { FileBadge } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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

    const searchTerm = searchParams.get('search') || '';
    const itemsPerPage = Number(searchParams.get('per_page')) || 10;
    const [currentPage, setCurrentPage] = useState(Number(searchParams.get('page')) || 1);

    useEffect(() => {
        getPsiraFeesPayableHistory().then(data => {
            setAllPayable(data);
            setLoading(false);
        });
    }, []);

    const filteredItems = useMemo(() => {
        return allPayable.filter((item: PsiraFeePayable) => {
            if (!searchTerm.trim()) return true;
            const lowerCaseSearchTerm = searchTerm.toLowerCase();
            return (
                item.studentName.toLowerCase().includes(lowerCaseSearchTerm) ||
                (item.studentNumber && item.studentNumber.toLowerCase().includes(lowerCaseSearchTerm))
            );
        });
    }, [allPayable, searchTerm]);
    
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, itemsPerPage]);

    const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
    const paginatedItems = filteredItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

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
                    </Table>
                    <div className="flex items-center justify-between p-4 border-t">
                        <div className="text-sm text-muted-foreground">
                            Showing {paginatedItems.length} of {filteredItems.length} results.
                        </div>
                        <div className="flex items-center gap-4">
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

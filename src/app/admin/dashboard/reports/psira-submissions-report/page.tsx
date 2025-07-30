
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAllSubmissions, type PsiraBatchSubmission } from '@/app/admin/dashboard/classes/[id]/psira-submissions/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { FileBadge } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-44" />
            <Card>
                <CardHeader>
                    <Skeleton className="h-7 w-1/2" />
                    <Skeleton className="h-5 w-3/4 mt-2" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}

export default function PsiraSubmissionsReportPage() {
    const router = useRouter();
    const [allSubmissions, setAllSubmissions] = useState<PsiraBatchSubmission[]>([]);
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        getAllSubmissions().then(data => {
            setAllSubmissions(data);
            setLoading(false);
        });
    }, []);

    const totalAmount = allSubmissions.reduce((sum, sub) => sum + sub.totalAmount, 0);

    if (loading) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-6xl mx-auto">
                    <PageSkeleton />
                </div>
            </div>
        );
    }
    
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileBadge className="h-6 w-6" />
                            PSIRA Submissions Report
                        </CardTitle>
                        <CardDescription>
                            A comprehensive log of all course result batches submitted to PSIRA.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Course</TableHead>
                                    <TableHead>Submission Number</TableHead>
                                    <TableHead># Students</TableHead>
                                    <TableHead>Price per Student</TableHead>
                                    <TableHead className="text-right">Total Amount Paid</TableHead>
                                    <TableHead>Date Submitted</TableHead>
                                    <TableHead>Captured By</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {allSubmissions.length > 0 ? (
                                    allSubmissions.map((sub) => (
                                        <TableRow key={sub.id}>
                                            <TableCell>
                                                 <div className="font-medium">{sub.courseName}</div>
                                                <div className="text-xs text-muted-foreground">{sub.classCode}</div>
                                            </TableCell>
                                            <TableCell>{sub.submissionNumber}</TableCell>
                                            <TableCell className="text-center">{sub.numberOfStudents}</TableCell>
                                            <TableCell className="font-mono">{sub.pricePerStudent.toFixed(2)}</TableCell>
                                            <TableCell className="text-right font-mono font-semibold">{sub.totalAmount.toFixed(2)}</TableCell>
                                            <TableCell>{format(parseISO(sub.dateSubmitted), 'dd MMM yyyy')}</TableCell>
                                            <TableCell>{sub.submittedByName}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">
                                            No PSIRA submissions have been recorded yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                            <TableFooter>
                                <TableRow>
                                    <TableCell colSpan={4} className="font-bold text-right">Total</TableCell>
                                    <TableCell className="text-right font-bold font-mono text-base">{totalAmount.toFixed(2)}</TableCell>
                                    <TableCell colSpan={2}></TableCell>
                                </TableRow>
                            </TableFooter>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}


'use server';

import { getAllSubmissions } from '@/app/admin/dashboard/classes/[id]/psira-submissions/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { FileBadge } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default async function PsiraSubmissionsReportPage() {
    const allSubmissions = await getAllSubmissions();
    
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/reports">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Reports
                        </Link>
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileBadge className="h-6 w-6" />
                            PSIRA Submissions Report
                        </CardTitle>
                        <CardDescription>
                            A comprehensive log of all course results submitted to PSIRA.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Course</TableHead>
                                    <TableHead>Submission Number</TableHead>
                                    <TableHead>Date Paid</TableHead>
                                    <TableHead className="text-right">Amount Paid</TableHead>
                                    <TableHead>Date Logged</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {allSubmissions.length > 0 ? (
                                    allSubmissions.map((sub) => (
                                        <TableRow key={sub.id}>
                                            <TableCell>
                                                <div className="font-medium">{sub.studentName}</div>
                                                <div className="text-xs text-muted-foreground">{sub.studentNumber}</div>
                                            </TableCell>
                                            <TableCell>
                                                 <div className="font-medium">{sub.courseName}</div>
                                                <div className="text-xs text-muted-foreground">{sub.courseCode}</div>
                                            </TableCell>
                                            <TableCell>{sub.submissionNumber}</TableCell>
                                            <TableCell>{format(parseISO(sub.datePaid), 'dd MMM yyyy')}</TableCell>
                                            <TableCell className="text-right font-mono">{sub.amountPaid.toFixed(2)}</TableCell>
                                            <TableCell>{format(parseISO(sub.submittedAt), 'dd MMM yyyy')}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            No PSIRA submissions have been recorded yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

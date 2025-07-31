

'use client';

import { useState, useEffect } from 'react';
import { getUserProfileByEmail, getStudentDashboardData } from '../profile/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { Payment, AllocatedCourse } from '@/app/admin/dashboard/finance/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { AllClassResults } from '@/app/admin/dashboard/classes/[id]/results/actions';
import type { CourseWithPrice } from '@/app/admin/dashboard/prices/actions';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, History, Wallet, FileText, FileBadge } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO, isBefore, isAfter, endOfDay } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';


function HistorySkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-48" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-48 w-full" />
            </CardContent>
        </Card>
    )
}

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


type DashboardData = {
    paymentHistory: Payment[];
    classHistory: ClassData[];
    allResults: AllClassResults;
    coursesWithPrices: CourseWithPrice[];
};

type AllocationRecord = AllocatedCourse & {
    payment: Payment;
}

export default function ClassHistoryPage() {
    const [user, setUser] = useState<UserData | null>(null);
    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    

     useEffect(() => {
        const fetchUserAndDashboardData = async () => {
            const email = localStorage.getItem('loggedInUserEmail');
            if (!email) {
                setError('Could not identify the logged-in user. Please log in again.');
                setLoading(false);
                return;
            }

            try {
                const profile = await getUserProfileByEmail(email);
                setUser(profile);
                
                if (profile?.roles.includes('student')) {
                    const data = await getStudentDashboardData(profile.id);
                    setDashboardData(data);
                } else if (!profile) {
                    setError('Could not find a profile for the logged-in user.');
                }

            } catch (e) {
                setError('An error occurred while fetching your history.');
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        fetchUserAndDashboardData();
    }, []);

    const isStudent = user?.roles.includes('student');
    
    const allAllocations: AllocationRecord[] = dashboardData?.paymentHistory
        .flatMap(payment => 
            (payment.courses || []).map(course => ({
                ...course,
                payment,
            }))
        )
        .sort((a, b) => {
            const dateA = a.payment.allocatedAt ? new Date(a.payment.allocatedAt) : new Date(0);
            const dateB = b.payment.allocatedAt ? new Date(b.payment.allocatedAt) : new Date(0);
            return dateB.getTime() - dateA.getTime();
        }) || [];

    const coursesWithPricesMap = new Map(dashboardData?.coursesWithPrices.map(c => [c.id, c]));

    const positivePayments = dashboardData?.paymentHistory.filter(p => p.amount >= 0) || [];
    const negativeTransactions = dashboardData?.paymentHistory.filter(p => p.amount < 0) || [];
    
    const totalPayments = positivePayments.reduce((sum, payment) => sum + payment.amount, 0);
    const totalRefundsAndDeductions = negativeTransactions.reduce((sum, payment) => sum + Math.abs(payment.amount), 0);
    
    const totalCourseFees = dashboardData?.classHistory.reduce((sum, cls) => {
        const courseInfo = coursesWithPricesMap.get(cls.courseId);
        return sum + (courseInfo?.price || 0);
    }, 0) || 0;
    
    const totalPsiraFees = allAllocations
        .filter(alloc => alloc.isPsiraFee)
        .reduce((sum, alloc) => sum + alloc.allocatedAmount, 0);

    const totalCost = totalCourseFees + totalPsiraFees;
    const balance = totalCost - totalPayments + totalRefundsAndDeductions;
    
    const psiraAllocations = allAllocations.filter(alloc => alloc.isPsiraFee);


    return (
        <div className="p-4 md:p-8">
             <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold font-headline">Financial History</h1>
                    <p className="text-muted-foreground mt-1">
                        View your financial summary, payments, and allocations.
                    </p>
                </div>
                {loading && <div className="space-y-8"><HistorySkeleton /><HistorySkeleton /></div>}
                {error && !loading && (
                     <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {!loading && !error && user && (
                    !isStudent ? (
                         <Card>
                            <CardContent className="pt-6">
                                <p className="text-muted-foreground text-center">This information is only available for students.</p>
                            </CardContent>
                         </Card>
                    ) : (
                        dashboardData && (
                        <>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><FileText className="h-6 w-6" /> Financial Summary</CardTitle>
                                </CardHeader>
                                <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                                    <div className="space-y-1 rounded-md border p-3 bg-muted/25">
                                        <Label className="text-muted-foreground">Total Course Fees</Label>
                                        <p className="font-mono text-xl font-semibold">{totalCourseFees.toFixed(2)}</p>
                                    </div>
                                    <div className="space-y-1 rounded-md border p-3 bg-muted/25">
                                        <Label className="text-muted-foreground">Total PSIRA Fees</Label>
                                        <p className="font-mono text-xl font-semibold">{totalPsiraFees.toFixed(2)}</p>
                                    </div>
                                    <div className="space-y-1 rounded-md border p-3 bg-muted/25">
                                        <Label className="text-muted-foreground">Total Payments Made</Label>
                                        <p className="font-mono text-xl font-semibold text-green-600">{totalPayments.toFixed(2)}</p>
                                    </div>
                                    <div className="space-y-1 rounded-md border p-3 bg-muted/25">
                                        <Label className="text-muted-foreground">Refunds/Deductions</Label>
                                        <p className="font-mono text-xl font-semibold text-destructive">{totalRefundsAndDeductions.toFixed(2)}</p>
                                    </div>
                                    <div className="space-y-1 rounded-md border p-3 bg-muted/25">
                                        <Label className="text-muted-foreground">
                                            {balance > 0.001 ? 'Outstanding Balance' : (balance < -0.001 ? 'Credit Balance' : 'Account Balance')}
                                        </Label>
                                        <p className={cn(
                                            "font-mono text-xl font-semibold",
                                            balance > 0.001 && "text-destructive",
                                            balance < -0.001 && "text-green-600"
                                        )}>
                                            {Math.abs(balance).toFixed(2)}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><Wallet className="h-6 w-6" /> Payment History</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Method</TableHead>
                                                <TableHead className="text-right">Amount Paid</TableHead>
                                                <TableHead>Status</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {positivePayments.length > 0 ? (
                                                positivePayments.map((payment) => 
                                                    <TableRow key={payment.id}>
                                                        <TableCell>{format(parseISO(payment.paymentDate), 'dd MMM yyyy')}</TableCell>
                                                        <TableCell><Badge variant={getMethodBadgeVariant(payment.paymentMethod)}>{payment.paymentMethod}</Badge></TableCell>
                                                        <TableCell className="text-right font-mono">{payment.amount.toFixed(2)}</TableCell>
                                                        <TableCell>
                                                            {payment.allocated ? (
                                                                <Badge variant="default" className="bg-green-100 text-green-800">Allocated</Badge>
                                                            ) : (
                                                                <Badge variant="secondary">Unallocated</Badge>
                                                            )}
                                                        </TableCell>
                                                    </TableRow>
                                                )
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="h-24 text-center">No payment history found.</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                            
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><History className="h-6 w-6" /> Allocation History</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Allocated To</TableHead>
                                                <TableHead className="text-right">Allocated Amount</TableHead>
                                                <TableHead>Allocation Date</TableHead>
                                                <TableHead>Payment Code</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                             {allAllocations.length > 0 ? (
                                                allAllocations.map((allocation, index) => 
                                                    <TableRow key={allocation.allocationId || `${allocation.payment.id}-${allocation.courseId}-${index}`}>
                                                        <TableCell>{allocation.courseName}</TableCell>
                                                        <TableCell className="text-right font-mono">{allocation.allocatedAmount.toFixed(2)}</TableCell>
                                                        <TableCell>
                                                            {allocation.payment.allocatedAt ? format(parseISO(allocation.payment.allocatedAt), 'dd MMM yyyy') : 'N/A'}
                                                        </TableCell>
                                                        <TableCell className="font-mono">{allocation.payment.paymentNumber}</TableCell>
                                                    </TableRow>
                                                )
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="h-24 text-center">No allocation history found.</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><FileBadge className="h-6 w-6" /> PSIRA Fee History</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>For Course</TableHead>
                                                <TableHead className="text-right">Amount Paid</TableHead>
                                                <TableHead>Allocation Date</TableHead>
                                                <TableHead>Payment Code</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                             {psiraAllocations.length > 0 ? (
                                                psiraAllocations.map((allocation, index) => 
                                                    <TableRow key={`psira-${allocation.allocationId || `${allocation.payment.id}-${allocation.courseId}-${index}`}`}>
                                                        <TableCell>{allocation.courseName.replace('PSIRA Course Report Fee for ', '')}</TableCell>
                                                        <TableCell className="text-right font-mono">{allocation.allocatedAmount.toFixed(2)}</TableCell>
                                                        <TableCell>
                                                            {allocation.payment.allocatedAt ? format(parseISO(allocation.payment.allocatedAt), 'dd MMM yyyy') : 'N/A'}
                                                        </TableCell>
                                                        <TableCell className="font-mono">{allocation.payment.paymentNumber}</TableCell>
                                                    </TableRow>
                                                )
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="h-24 text-center">No PSIRA fees have been allocated.</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </>
                    ))
                )}
            </div>
        </div>
    );
}

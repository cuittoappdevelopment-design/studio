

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
import { AlertCircle, History, School, CheckCircle, Clock, Wallet, FileText, Award, ChevronDown, Tag, FileBadge } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO, isBefore, isAfter, endOfDay } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getCourseById } from '@/app/admin/dashboard/courses/actions';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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


function getClassStatus(startDate: string, endDate: string): { text: 'Upcoming' | 'Active' | 'Completed'; icon: React.ReactNode; className: string } {
    const now = new Date();
    const start = parseISO(startDate);
    const end = endOfDay(parseISO(endDate));
    
    if (isBefore(now, start)) {
        return { text: 'Upcoming', icon: <Clock className="mr-2 h-4 w-4" />, className: 'bg-yellow-100 text-yellow-800' };
    }
    if (isAfter(now, end)) {
        return { text: 'Completed', icon: <CheckCircle className="mr-2 h-4 w-4" />, className: 'bg-green-100 text-green-800' };
    }
    return { text: 'Active', icon: <Clock className="mr-2 h-4 w-4" />, className: 'bg-blue-100 text-blue-800' };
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
    
    // Financial Calculations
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
                    <h1 className="text-3xl font-bold font-headline">Class & Payment History</h1>
                    <p className="text-muted-foreground mt-1">
                        View your enrollments, results, and payments.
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
                                    <CardTitle className="flex items-center gap-2"><Tag className="h-6 w-6" /> Financial Summary</CardTitle>
                                </CardHeader>
                                <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                                    <CardTitle className="flex items-center gap-2"><School className="h-6 w-6" /> Class Enrollment History</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Course</TableHead>
                                                <TableHead>Dates</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Results</TableHead>
                                                <TableHead className="text-center">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {dashboardData.classHistory.length > 0 ? (
                                                dashboardData.classHistory.sort((a,b) => parseISO(b.startDate).getTime() - parseISO(a.startDate).getTime()).map((cls) => {
                                                    const status = getClassStatus(cls.startDate, cls.endDate);
                                                    const isCompleted = status.text === 'Completed';
                                                    const studentResult = dashboardData.allResults[cls.id]?.[user.id];
                                                    const hasResults = studentResult && Object.keys(studentResult.modules || {}).length > 0;
                                                    
                                                    return (
                                                        <TableRow key={cls.id}>
                                                            <TableCell><div className="font-medium">{cls.courseName}</div></TableCell>
                                                            <TableCell>{format(parseISO(cls.startDate), 'dd MMM yyyy')} - {format(parseISO(cls.endDate), 'dd MMM yyyy')}</TableCell>
                                                            <TableCell><Badge variant="outline" className={status.className}>{status.icon}{status.text}</Badge></TableCell>
                                                            <TableCell>
                                                                {hasResults ? (
                                                                    <Badge className="bg-green-100 text-green-800 hover:bg-green-100/80"><CheckCircle className="mr-1.5 h-3 w-3" />Captured</Badge>
                                                                ) : (
                                                                    <Badge variant="outline">Pending</Badge>
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="text-center">
                                                                {(hasResults || isCompleted) && (
                                                                    <DropdownMenu>
                                                                        <DropdownMenuTrigger asChild>
                                                                            <Button variant="outline" size="sm" className="h-8 w-8 p-0 sm:h-9 sm:w-auto sm:px-3">
                                                                                <span className="sr-only sm:not-sr-only">View</span>
                                                                                <ChevronDown className="ml-0 h-4 w-4 sm:ml-2" />
                                                                            </Button>
                                                                        </DropdownMenuTrigger>
                                                                        <DropdownMenuContent align="end">
                                                                            {hasResults && (
                                                                                <DropdownMenuItem asChild>
                                                                                    <Link href={`/dashboard/results/${cls.id}`}>
                                                                                        <FileText className="mr-2 h-4 w-4" />
                                                                                        Statement of Results
                                                                                    </Link>
                                                                                </DropdownMenuItem>
                                                                            )}
                                                                            {isCompleted && (
                                                                                <DropdownMenuItem asChild>
                                                                                    <Link href={`/dashboard/certificate/${cls.id}`}>
                                                                                        <Award className="mr-2 h-4 w-4" />
                                                                                        Certificate of Achievement
                                                                                    </Link>
                                                                                </DropdownMenuItem>
                                                                            )}
                                                                        </DropdownMenuContent>
                                                                    </DropdownMenu>
                                                                )}
                                                            </TableCell>
                                                        </TableRow>
                                                    );
                                                })
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="h-24 text-center">No class history found.</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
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

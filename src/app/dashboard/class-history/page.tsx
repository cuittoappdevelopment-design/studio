

'use client';

import { useState, useEffect } from 'react';
import { getUserProfileByEmail, getStudentDashboardData } from '../profile/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import type { Payment } from '@/app/admin/dashboard/finance/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { AllClassResults } from '@/app/admin/dashboard/classes/[id]/results/actions';
import type { CourseWithPrice } from '@/app/admin/dashboard/prices/actions';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, History, School, CheckCircle, Clock, Wallet, FileText, Award, ChevronDown } from 'lucide-react';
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

const calculateStudentAverage = (courseModules: any[], studentResults: any): number | null => {
    if (!courseModules || courseModules.length === 0 || !studentResults) return null;
    
    const calculateModuleAverage = (finalMark?: number, practicalMark?: number): number | null => {
        const marks = [];
        if (finalMark !== undefined && finalMark !== null) marks.push(finalMark);
        if (practicalMark !== undefined && practicalMark !== null) marks.push(practicalMark);
        if (marks.length === 0) return null;
        const sum = marks.reduce((acc, mark) => acc + mark, 0);
        return sum / marks.length;
    };

    const moduleAverages = courseModules.map(module => {
        const moduleResult = studentResults.modules?.[module.id];
        if (!moduleResult) return null;
        return calculateModuleAverage(moduleResult.finalMark, moduleResult.practicalMark);
    }).filter((avg): avg is number => avg !== null);

    if (moduleAverages.length === 0) return null;
    const sum = moduleAverages.reduce((acc, avg) => acc + avg, 0);
    return sum / moduleAverages.length;
};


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

export default function ClassHistoryPage() {
    const [user, setUser] = useState<UserData | null>(null);
    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [courseDetails, setCourseDetails] = useState<Record<string, any>>({});
    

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
                    
                    const courseDataMap: Record<string, any> = {};
                    for (const cls of data.classHistory) {
                        if (!courseDataMap[cls.courseId]) {
                            const course = await getCourseById(cls.courseId);
                            courseDataMap[cls.courseId] = course;
                        }
                    }
                    setCourseDetails(courseDataMap);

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

    const coursePriceMap = new Map(dashboardData?.coursesWithPrices.map(c => [c.id, c.price]));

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
                                    <CardTitle className="flex items-center gap-2"><School className="h-6 w-6" /> Class Enrollment History</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Course</TableHead>
                                                <TableHead>Dates</TableHead>
                                                <TableHead className="text-right">Price</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Results</TableHead>
                                                <TableHead className="text-center">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {dashboardData.classHistory.length > 0 ? (
                                                dashboardData.classHistory.map((cls) => {
                                                    const status = getClassStatus(cls.startDate, cls.endDate);
                                                    const studentResult = dashboardData.allResults[cls.id]?.[user.id];
                                                    const hasResults = studentResult && Object.keys(studentResult.modules || {}).length > 0;
                                                    const price = coursePriceMap.get(cls.courseId);
                                                    const course = courseDetails[cls.courseId];
                                                    const finalMark = course ? calculateStudentAverage(course.modules, studentResult) : null;
                                                    const hasPassed = finalMark !== null && finalMark >= 60;
                                                    
                                                    return (
                                                        <TableRow key={cls.id}>
                                                            <TableCell><div className="font-medium">{cls.courseName}</div></TableCell>
                                                            <TableCell>{format(parseISO(cls.startDate), 'dd MMM yyyy')} - {format(parseISO(cls.endDate), 'dd MMM yyyy')}</TableCell>
                                                            <TableCell className="text-right font-mono">
                                                                {price !== undefined ? price.toFixed(2) : 'N/A'}
                                                            </TableCell>
                                                            <TableCell><Badge variant="outline" className={status.className}>{status.icon}{status.text}</Badge></TableCell>
                                                            <TableCell>
                                                                {hasResults ? (
                                                                    <Badge className="bg-green-100 text-green-800 hover:bg-green-100/80"><CheckCircle className="mr-1.5 h-3 w-3" />Captured</Badge>
                                                                ) : (
                                                                    <Badge variant="outline">Pending</Badge>
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="text-center">
                                                                {hasResults && (
                                                                    <DropdownMenu>
                                                                        <DropdownMenuTrigger asChild>
                                                                            <Button variant="outline" size="sm" className="h-8 w-8 p-0 sm:h-9 sm:w-auto sm:px-3">
                                                                                <span className="sr-only sm:not-sr-only">View</span>
                                                                                <ChevronDown className="ml-0 h-4 w-4 sm:ml-2" />
                                                                            </Button>
                                                                        </DropdownMenuTrigger>
                                                                        <DropdownMenuContent align="end">
                                                                            <DropdownMenuItem asChild>
                                                                                <Link href={`/dashboard/results/${cls.id}`}>
                                                                                    <FileText className="mr-2 h-4 w-4" />
                                                                                    Statement of Results
                                                                                </Link>
                                                                            </DropdownMenuItem>
                                                                            {hasPassed && (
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
                                                    <TableCell colSpan={6} className="h-24 text-center">No class history found.</TableCell>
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
                                                <TableHead className="text-right">Amount</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {dashboardData.paymentHistory.length > 0 ? (
                                                dashboardData.paymentHistory.map((payment) => (
                                                    <TableRow key={payment.id}>
                                                        <TableCell>{format(parseISO(payment.paymentDate), 'dd MMM yyyy')}</TableCell>
                                                        <TableCell className="text-right font-mono">{payment.amount.toFixed(2)}</TableCell>
                                                    </TableRow>
                                                ))
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={2} className="h-24 text-center">No payment history found.</TableCell>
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



'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import type { UserData } from '@/app/admin/dashboard/actions';
import { User, Building, Shield, Clock, CheckCircle, Wallet, School, History, Tag, Eye, FileBadge } from 'lucide-react';
import { Separator } from '../ui/separator';
import type { Payment, AllocatedCourse, Payable } from '@/app/admin/dashboard/finance/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO, isBefore, isAfter, endOfDay } from 'date-fns';
import type { AllClassResults } from '@/app/admin/dashboard/classes/[id]/results/actions';
import type { CourseWithPrice } from '@/app/admin/dashboard/prices/actions';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Slider } from '../ui/slider';
import { getCurrentPsiraReportPrice, type PsiraReportPrice } from '@/app/admin/dashboard/psira-prices/actions';


type ViewStudentDetailsProps = {
    student: UserData;
    paymentHistory: Payment[];
    classHistory: ClassData[];
    allResults: AllClassResults;
    coursesWithPrices: CourseWithPrice[];
    payableHistory: Payable[];
    viewMode: 'admin' | 'student';
}

type AllocationRecord = AllocatedCourse & {
    payment: Payment;
}

function getRoleBadgeVariant(role: string) {
    switch (role) {
        case 'admin':
            return 'default';
        case 'supervisor':
            return 'secondary';
        case 'admin_clerk':
            return 'secondary';
        case 'employee':
            return 'secondary';
        case 'student':
        case 'user':
            return 'outline';
        default:
            return 'outline';
    }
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


export default function ViewStudentDetails({ student, paymentHistory = [], classHistory = [], allResults = {}, coursesWithPrices = [], payableHistory = [], viewMode }: ViewStudentDetailsProps) {
    
    const [isSheetViewVisible, setIsSheetViewVisible] = useState(false);
    const [viewingSheetUri, setViewingSheetUri] = useState<string | null>(null);
    const [zoomLevel, setZoomLevel] = useState([1]);
    const [currentPsiraPrice, setCurrentPsiraPrice] = useState<PsiraReportPrice | null>(null);

    useEffect(() => {
        getCurrentPsiraReportPrice().then(price => {
            setCurrentPsiraPrice(price);
        });
    }, []);

    const handleViewSheetClick = (imageUri: string) => {
        setViewingSheetUri(imageUri);
        setZoomLevel([1]);
        setIsSheetViewVisible(true);
    };

    const isStudent = student.roles.includes('student');
    const isEmployee = student.roles.includes('employee');
    const isUserOnly = student.roles.includes('user') && !isStudent && !isEmployee;

    // Financial Calculations
    const coursesWithPricesMap = new Map(coursesWithPrices.map(c => [c.id, c]));

    const positivePayments = paymentHistory.filter(p => p.amount >= 0);
    const negativeTransactions = paymentHistory.filter(p => p.amount < 0);
    
    const totalPayments = positivePayments.reduce((sum, payment) => sum + payment.amount, 0);
    const totalRefundsAndDeductions = negativeTransactions.reduce((sum, payment) => sum + Math.abs(payment.amount), 0);
    
    const totalCourseFees = payableHistory.filter(p => p.type === 'Course Fee').reduce((sum, p) => sum + p.amount, 0);
    const totalPsiraFeesPayable = payableHistory.filter(p => p.type === 'PSIRA Fee').reduce((sum, p) => sum + p.amount, 0);

    const allAllocations: AllocationRecord[] = paymentHistory
        .flatMap(payment => 
            (payment.courses || []).map(course => ({
                ...course,
                payment,
            }))
        );

    const psiraFeesPayable = classHistory.map(cls => {
        return {
            classId: cls.id,
            courseName: cls.courseName,
            startDate: cls.startDate,
            psiraPrice: currentPsiraPrice?.price || 0
        };
    }).filter(fee => fee.psiraPrice > 0);

    const totalCost = totalCourseFees + totalPsiraFeesPayable;
    const balance = totalCost - totalPayments + totalRefundsAndDeductions;
    

    return (
        <div className="space-y-8">
            <Card className="max-w-4xl mx-auto">
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <div className="bg-primary text-primary-foreground rounded-full p-3">
                            <User className="h-8 w-8" />
                        </div>
                        <div>
                            <CardTitle className="text-3xl font-bold">{student.name}</CardTitle>
                            <CardDescription>{student.email}</CardDescription>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-4">
                        {student.roles.map(role => (
                            <Badge key={role} variant={getRoleBadgeVariant(role)} className="capitalize text-sm py-1 px-3">
                                {role === 'admin' && <Shield className="mr-1.5 h-4 w-4" />}
                                {role === 'supervisor' && <Shield className="mr-1.5 h-4 w-4" />}
                                {role === 'admin_clerk' && <Shield className="mr-1.5 h-4 w-4" />}
                                {role === 'employee' && <Building className="mr-1.5 h-4 w-4" />}
                                {role === 'student' && <User className="mr-1.5 h-4 w-4" />}
                                {role.replace('_', ' ')}
                            </Badge>
                        ))}
                    </div>
                </CardHeader>
                <CardContent className="space-y-6 pt-2">

                    {(isStudent || isEmployee) && (student.identityNumber || student.cellNumber || student.address) && (
                        <div>
                            <Separator className="my-4" />
                            <h3 className="text-lg font-semibold mb-3">Personal Information</h3>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <Label className="text-muted-foreground">Identity Number</Label>
                                    <p className="font-medium text-lg">{student.identityNumber || 'N/A'}</p>
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-muted-foreground">Cell Number</Label>
                                    <p className="font-medium text-lg">{student.cellNumber || 'N/A'}</p>
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-muted-foreground">PSIRA Number</Label>
                                    <p className="font-medium text-lg">{student.psiraNumber || 'N/A'}</p>
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-muted-foreground">Date Created</Label>
                                    <p className="font-medium text-lg">{student.createdAt ? format(parseISO(student.createdAt), 'PPP') : 'N/A'}</p>
                                </div>
                                {viewMode === 'admin' && student.authCode && (
                                    <div className="space-y-1">
                                        <Label className="text-muted-foreground">Authentication Code</Label>
                                        <p className="font-mono text-lg">{student.authCode}</p>
                                    </div>
                                )}
                            </div>
                            <div className="space-y-1 mt-4">
                                <Label className="text-muted-foreground">Address</Label>
                                <p className="font-medium text-lg whitespace-pre-wrap">{student.address || 'N/A'}</p>
                            </div>
                        </div>
                    )}
                    
                    {isUserOnly && (
                        <div>
                            <Separator className="my-4" />
                            <h3 className="text-lg font-semibold mb-3">User Information</h3>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <Label className="text-muted-foreground">System Number</Label>
                                    <p className="font-medium text-lg">{student.userNumber || 'N/A'}</p>
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-muted-foreground">Date Created</Label>
                                    <p className="font-medium text-lg">{student.createdAt ? format(parseISO(student.createdAt), 'PPP') : 'N/A'}</p>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {isStudent && (
                        <div>
                            <Separator className="my-4" />
                            <h3 className="text-lg font-semibold mb-3">Student Information</h3>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <Label className="text-muted-foreground">Student Number</Label>
                                    <p className="font-medium text-lg">{student.studentNumber || 'N/A'}</p>
                                </div>
                                {viewMode === 'admin' && student.authCode && (
                                    <div className="space-y-1">
                                        <Label className="text-muted-foreground">Authentication Code</Label>
                                        <p className="font-mono text-lg">{student.authCode}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                
                    {isEmployee && (
                        <div>
                            <Separator className="my-4" />
                            <h3 className="text-lg font-semibold mb-3">Employee Information</h3>
                             <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <Label className="text-muted-foreground">Employee Number</Label>
                                    <p className="font-medium text-lg">{student.employeeNumber || 'N/A'}</p>
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-muted-foreground">Payroll Number</Label>
                                    <p className="font-medium text-lg">{student.payrollNumber || 'N/A'}</p>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {isStudent && (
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
                                <p className="font-mono text-xl font-semibold">{totalPsiraFeesPayable.toFixed(2)}</p>
                            </div>
                            <div className="space-y-1 rounded-md border p-3 bg-muted/25">
                                <Label className="text-muted-foreground">Total Payments</Label>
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
                            <CardTitle className="flex items-center gap-2"><FileBadge className="h-6 w-6" /> Accounts Payable History</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Course</TableHead>
                                        <TableHead>Liability Type</TableHead>
                                        <TableHead>Date Generated</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {payableHistory.length > 0 ? (
                                        payableHistory.map((payable) => (
                                            <TableRow key={payable.id}>
                                                <TableCell>
                                                    <div className="font-medium">{payable.courseName}</div>
                                                    <div className="text-xs text-muted-foreground">{payable.classCode}</div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={payable.type === 'PSIRA Fee' ? 'secondary' : 'outline'}>{payable.type}</Badge>
                                                </TableCell>
                                                <TableCell>{format(parseISO(payable.dateGenerated), 'dd MMM yyyy, HH:mm')}</TableCell>
                                                <TableCell className="text-right font-mono font-semibold">{payable.amount.toFixed(2)}</TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center">
                                                No accounts payable history found for this student.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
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
                                        <TableHead>Class ID</TableHead>
                                        <TableHead>Course</TableHead>
                                        <TableHead>Instructor</TableHead>
                                        <TableHead>Dates</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Results</TableHead>
                                        <TableHead>Result Sheet</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {classHistory.length > 0 ? (
                                        classHistory.map((cls) => {
                                            const status = getClassStatus(cls.startDate, cls.endDate);
                                            const studentResult = allResults[cls.id]?.[student.id];
                                            const hasResults = studentResult && Object.keys(studentResult.modules || {}).length > 0;
                                            const resultSheetImageUri = studentResult?.resultSheetImageUri;
                                            const price = coursesWithPricesMap.get(cls.courseId)?.price;

                                            return (
                                                <TableRow key={cls.id}>
                                                    <TableCell>
                                                        <div className="font-medium font-mono">#{cls.classIdNumber}</div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="font-medium">{cls.courseName}</div>
                                                        <div className="text-sm text-muted-foreground">{cls.instructorName}</div>
                                                    </TableCell>
                                                    <TableCell>{cls.instructorName}</TableCell>
                                                    <TableCell>
                                                        {format(parseISO(cls.startDate), 'dd MMM yyyy')} - {format(parseISO(cls.endDate), 'dd MMM yyyy')}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className={status.className}>{status.icon}{status.text}</Badge>
                                                    </TableCell>
                                                     <TableCell>
                                                        {hasResults ? (
                                                            <Badge className="bg-green-100 text-green-800 hover:bg-green-100/80">
                                                                <CheckCircle className="mr-1.5 h-3 w-3" />
                                                                Captured ({studentResult.updatedAt ? format(parseISO(studentResult.updatedAt), 'dd/MM/yy') : ''})
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="outline">Pending</Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        {resultSheetImageUri ? (
                                                             <Button variant="outline" size="icon" onClick={() => handleViewSheetClick(resultSheetImageUri)}>
                                                                <Eye className="h-4 w-4" />
                                                                <span className="sr-only">View Result Sheet</span>
                                                            </Button>
                                                        ) : (
                                                            <span>-</span>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={7} className="h-24 text-center">
                                                No class history found for this student.
                                            </TableCell>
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
                                        <TableHead>Payment Code</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Method</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paymentHistory.length > 0 ? (
                                        paymentHistory.map((payment) => (
                                            <TableRow key={payment.id}>
                                                <TableCell className="font-mono">{payment.paymentNumber ?? 'N/A'}</TableCell>
                                                <TableCell>{format(parseISO(payment.paymentDate), 'dd MMM yyyy')}</TableCell>
                                                <TableCell>
                                                    <Badge variant={getMethodBadgeVariant(payment.paymentMethod)}>{payment.paymentMethod}</Badge>
                                                </TableCell>
                                                <TableCell className={cn("text-right font-mono", payment.amount < 0 && "text-destructive")}>{payment.amount.toFixed(2)}</TableCell>
                                                <TableCell>
                                                    {payment.allocated ? (
                                                        <Badge variant="default" className="bg-green-100 text-green-800">Allocated</Badge>
                                                    ) : (
                                                        <Badge variant="secondary">Pending</Badge>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={5} className="h-24 text-center">
                                                No payment history found for this student.
                                            </TableCell>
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
                                        <TableHead>Course</TableHead>
                                        <TableHead className="text-right">Amount Allocated</TableHead>
                                        <TableHead>Allocation Date</TableHead>
                                        <TableHead>Payment Code</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {allAllocations.length > 0 ? (
                                        allAllocations.map((allocation, index) => (
                                            <TableRow key={allocation.allocationId || `${allocation.payment.id}-${allocation.courseId}-${index}`}>
                                                <TableCell className="font-medium">{allocation.courseName}</TableCell>
                                                <TableCell className="text-right font-mono">{allocation.allocatedAmount.toFixed(2)}</TableCell>
                                                <TableCell>
                                                    {allocation.payment.allocatedAt ? format(parseISO(allocation.payment.allocatedAt), 'dd MMM yyyy') : 'N/A'}
                                                </TableCell>
                                                <TableCell className="font-mono">{allocation.payment.paymentNumber ?? 'N/A'}</TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center">
                                                No allocation history found.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                 </>
            )}

            <Dialog open={isSheetViewVisible} onOpenChange={setIsSheetViewVisible}>
                <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Scanned Result Sheet</DialogTitle>
                        <DialogDescription>
                            Review the scanned sheet. Use the slider to zoom in and out.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="p-4 border rounded-md w-full h-96 overflow-auto bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={viewingSheetUri || ''}
                            alt="Scanned Sheet"
                            className="transition-transform duration-200 origin-top-left"
                            style={{ transform: `scale(${zoomLevel[0]})` }}
                        />
                    </div>
                    <DialogFooter className="sm:justify-start">
                        <div className="flex items-center gap-4 w-full">
                            <Label>Zoom</Label>
                            <Slider
                                defaultValue={[1]}
                                value={zoomLevel}
                                onValueChange={setZoomLevel}
                                min={0.5}
                                max={3}
                                step={0.1}
                            />
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

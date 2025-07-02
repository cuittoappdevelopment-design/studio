'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { format, parseISO } from 'date-fns';
import { type Payment } from '@/app/admin/dashboard/finance/actions';
import { cn } from '@/lib/utils';

export default function ViewAllocationDetails({ payment }: { payment: Payment }) {
    
    const totalAllocated = (payment.courses || []).reduce((sum, course) => sum + course.allocatedAmount, 0);
    const remainingBalance = Math.round((payment.amount - totalAllocated) * 100) / 100;

    return (
        <Card>
            <CardHeader>
                <CardTitle>View Allocation</CardTitle>
                <CardDescription>
                    Showing allocation details for payment #{payment.paymentNumber}. This is a read-only view.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                
                <div className="rounded-lg border bg-muted p-4 space-y-4">
                    <h3 className="font-semibold">Payment Details</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="space-y-1">
                            <p className="text-sm text-muted-foreground">Student Number</p>
                            <p className="font-medium">{payment.studentNumber}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm text-muted-foreground">Amount</p>
                            <p className="font-medium font-mono">{payment.amount.toFixed(2)}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm text-muted-foreground">Payment Date</p>
                            <p className="font-medium">{format(parseISO(payment.paymentDate), 'PPP')}</p>
                        </div>
                         <div className="space-y-1">
                            <p className="text-sm text-muted-foreground">Method</p>
                            <p className="font-medium">{payment.paymentMethod}</p>
                        </div>
                    </div>
                </div>

                <Separator />
                
                <div className="mt-4 space-y-2">
                    <h4 className="font-medium">Allocated Courses</h4>
                    {(payment.courses && payment.courses.length > 0) ? (
                        <div className="border rounded-md p-2 space-y-2">
                            {payment.courses.map(course => (
                                <div key={course.allocationId} className="flex items-center justify-between p-1">
                                    <div>
                                        <p>{course.courseName}</p>
                                        <p className="text-xs text-muted-foreground font-mono">{course.allocationId}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono">{course.allocatedAmount?.toFixed(2)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-4 border rounded-md">No courses were allocated for this payment.</p>
                    )}
                </div>
                
                <div className="mt-6 space-y-2 border-t pt-4">
                    <div className="flex justify-between font-medium text-muted-foreground">
                        <span>Payment Amount:</span>
                        <span className="font-mono">{payment.amount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-medium text-muted-foreground">
                        <span>Total Allocated:</span>
                        <span className="font-mono">{totalAllocated.toFixed(2)}</span>
                    </div>
                     <Separator />
                    <div className={cn('flex justify-between font-bold text-lg',
                        remainingBalance < 0 && 'text-destructive'
                    )}>
                        <span>Final Balance:</span>
                        <span className="font-mono">{remainingBalance.toFixed(2)}</span>
                    </div>
                </div>

            </CardContent>
        </Card>
    );
}

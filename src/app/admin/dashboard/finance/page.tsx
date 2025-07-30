
'use server';

import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PlusCircle, History, Landmark, Undo2, MinusCircle, Wallet } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

export default async function FinanceManagementPage() {

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold font-headline">Finance Management</h1>
                        <p className="text-muted-foreground mt-1">
                            Record and track student payments, refunds, and allocations.
                        </p>
                    </div>
                </div>
                
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Landmark className="h-6 w-6" />Actions</CardTitle>
                        <CardDescription>Perform financial transactions and processing.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-2">
                         <Button asChild>
                            <Link href="/admin/dashboard/finance/new">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Record New Payment
                            </Link>
                        </Button>
                        <Button asChild variant="secondary">
                            <Link href="/admin/dashboard/finance/refunds">
                                <Undo2 className="mr-2 h-4 w-4" />
                                Process Refund
                            </Link>
                        </Button>
                         <Button asChild variant="secondary">
                            <Link href="/admin/dashboard/finance/deductions">
                                <MinusCircle className="mr-2 h-4 w-4" />
                                Apply Deduction
                            </Link>
                        </Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><History className="h-6 w-6" />History & Reports</CardTitle>
                        <CardDescription>View historical financial data and reports.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline">
                            <Link href="/admin/dashboard/finance/payment-history">
                                <Wallet className="mr-2 h-4 w-4" />
                                Payment History
                            </Link>
                        </Button>
                         <Button asChild variant="outline">
                            <Link href="/admin/dashboard/finance/allocation-history">
                                <History className="mr-2 h-4 w-4" />
                                Allocation History
                            </Link>
                        </Button>
                         <Button asChild variant="outline">
                            <Link href="/admin/dashboard/finance/refund-history">
                                <Undo2 className="mr-2 h-4 w-4" />
                                Refund History
                            </Link>
                        </Button>
                        <Button asChild variant="outline">
                            <Link href="/admin/dashboard/finance/deduction-history">
                                <MinusCircle className="mr-2 h-4 w-4" />
                                Deduction History
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

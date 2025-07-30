
'use server';

import { getPayments } from './actions';
import PaymentHistoryList from '@/components/admin/payment-history-list';
import AllocationHistoryList from '@/components/admin/allocation-history-list';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PlusCircle, History, Landmark, FileBadge, Undo2, MinusCircle } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

export default async function FinanceManagementPage() {
    const allPayments = await getPayments();

    const allocatedPayments = allPayments.filter(p => p.allocated);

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
                    <div className="flex items-center gap-2 flex-wrap justify-end">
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
                        <Separator orientation="vertical" className="h-6 mx-2 hidden md:block" />
                         <Button asChild variant="outline">
                            <Link href="/admin/dashboard/finance/refund-history">
                                <History className="mr-2 h-4 w-4" />
                                Refund History
                            </Link>
                        </Button>
                        <Button asChild variant="outline">
                            <Link href="/admin/dashboard/finance/deduction-history">
                                <History className="mr-2 h-4 w-4" />
                                Deduction History
                            </Link>
                        </Button>
                    </div>
                </div>
                
                <PaymentHistoryList
                    title="Payment History"
                    description="A record of all payments received. Unallocated payments can be allocated from here."
                    icon={<Landmark className="h-6 w-6" />}
                    payments={allPayments.filter(p => p.amount > 0)}
                />

                <AllocationHistoryList
                    title="Allocation History"
                    description="A detailed log of how payments have been allocated to specific courses."
                    icon={<History className="h-6 w-6" />}
                    payments={allocatedPayments}
                    emptyMessage="No payments have been allocated yet."
                />
            </div>
        </div>
    );
}

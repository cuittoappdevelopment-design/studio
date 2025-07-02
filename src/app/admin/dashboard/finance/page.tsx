'use server';

import { getPayments } from './actions';
import PaymentsList from '@/components/admin/payments-list';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PlusCircle, Hourglass, History } from 'lucide-react';

export default async function FinanceManagementPage() {
    const allPayments = await getPayments();

    const pendingPayments = allPayments.filter(p => !p.allocated);
    const allocatedPayments = allPayments.filter(p => p.allocated);

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold font-headline">Finance Management</h1>
                        <p className="text-muted-foreground mt-1">
                            Record payments and allocate them to courses.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href="/admin/dashboard/finance/new">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Record New Payment
                        </Link>
                    </Button>
                </div>
                
                <PaymentsList
                    title="Pending Allocations"
                    description="Payments that need to be allocated to courses."
                    icon={<Hourglass className="h-6 w-6" />}
                    payments={pendingPayments}
                    showAllocateButton={true}
                    emptyMessage="No pending payments to allocate."
                />

                <PaymentsList
                    title="Allocation History"
                    description="A record of all fully allocated payments."
                    icon={<History className="h-6 w-6" />}
                    payments={allocatedPayments}
                    showAllocateButton={false}
                    emptyMessage="No payments have been allocated yet."
                />
            </div>
        </div>
    );
}

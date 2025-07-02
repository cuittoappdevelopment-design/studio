'use server';

import { getPayments } from './actions';
import PaymentsList from '@/components/admin/payments-list';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';

export default async function FinanceManagementPage() {
    const payments = await getPayments();

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold font-headline">Finance Management</h1>
                        <p className="text-muted-foreground mt-1">
                            View student payments and allocate them to courses.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href="/admin/dashboard/finance/new">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Record New Payment
                        </Link>
                    </Button>
                </div>
                
                <PaymentsList payments={payments} />
            </div>
        </div>
    );
}


'use server';

import { getPayments } from '../actions';
import PaymentHistoryList from '@/components/admin/payment-history-list';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Landmark } from 'lucide-react';
import BackButton from '@/components/admin/back-button';

export default async function PaymentHistoryPage() {
    const allPayments = await getPayments();

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                 <div className="mb-4">
                    <BackButton />
                </div>
                
                <PaymentHistoryList
                    title="Payment History"
                    description="A record of all payments received. Unallocated payments can be allocated from here."
                    icon={<Landmark className="h-6 w-6" />}
                    payments={allPayments.filter(p => p.amount > 0)}
                />
            </div>
        </div>
    );
}

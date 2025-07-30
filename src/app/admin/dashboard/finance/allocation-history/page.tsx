
'use server';

import { getPayments } from '../actions';
import AllocationHistoryList from '@/components/admin/allocation-history-list';
import BackButton from '@/components/admin/back-button';
import { History } from 'lucide-react';

export default async function AllocationHistoryPage() {
    const allPayments = await getPayments();
    const allocatedPayments = allPayments.filter(p => p.allocated);

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-4">
                    <BackButton />
                </div>
                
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

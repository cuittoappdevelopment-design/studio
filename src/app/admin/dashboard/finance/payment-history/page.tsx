
'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getPayments, type Payment } from '../actions';
import PaymentHistoryList from '@/components/admin/payment-history-list';
import BackButton from '@/components/admin/back-button';
import { Landmark, Search } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

function PaymentHistoryContent() {
    const searchParams = useSearchParams();
    const [allPayments, setAllPayments] = useState<Payment[]>([]);
    const [loading, setLoading] = useState(true);

    const searchTerm = searchParams.get('search') || '';
    const filterStatus = searchParams.get('status') || 'all';
    const itemsPerPage = Number(searchParams.get('per_page')) || 10;
    const currentPage = Number(searchParams.get('page')) || 1;
    const viewAll = searchParams.get('view') === 'all';

    useEffect(() => {
        getPayments().then(data => {
            // Filter out any payments with a negative amount, as these represent refunds.
            setAllPayments(data.filter(p => p.amount >= 0));
            setLoading(false);
        });
    }, []);

    const filteredPayments = useMemo(() => {
        return allPayments
            .filter(payment => {
                if (filterStatus === 'allocated') return payment.allocated;
                if (filterStatus === 'unallocated') return !payment.allocated;
                return true;
            })
            .filter(payment => {
                if (!searchTerm.trim()) return true;
                const lowerCaseSearchTerm = searchTerm.toLowerCase();
                return (
                    payment.studentName.toLowerCase().includes(lowerCaseSearchTerm) ||
                    (payment.studentNumber && payment.studentNumber.toLowerCase().includes(lowerCaseSearchTerm))
                );
            });
    }, [allPayments, searchTerm, filterStatus]);

    if (loading) {
        return <PageSkeleton />;
    }

    return (
        <div className="max-w-6xl mx-auto space-y-8">
             <div className="mb-4">
                <BackButton />
            </div>
            
            <PaymentHistoryList
                title="Payment History"
                description="A record of all payments received. Unallocated payments can be allocated from here."
                icon={<Landmark className="h-6 w-6" />}
                payments={filteredPayments}
                initialPage={currentPage}
                itemsPerPage={viewAll ? filteredPayments.length : itemsPerPage}
            />
        </div>
    );
}

export default function PaymentHistoryPage() {
    return (
        <div className="p-4 md:p-8">
            <Suspense fallback={<PageSkeleton />}>
                <PaymentHistoryContent />
            </Suspense>
        </div>
    );
}

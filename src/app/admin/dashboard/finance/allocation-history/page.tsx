
'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getPayments, type Payment } from '../actions';
import AllocationHistoryList from '@/components/admin/allocation-history-list';
import BackButton from '@/components/admin/back-button';
import { History } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

function AllocationHistoryContent() {
    const searchParams = useSearchParams();
    const [allPayments, setAllPayments] = useState<Payment[]>([]);
    const [loading, setLoading] = useState(true);

    const searchTerm = searchParams.get('search') || '';
    const filterStatus = searchParams.get('status') || 'all';
    const itemsPerPage = Number(searchParams.get('per_page')) || 10;
    const currentPage = Number(searchParams.get('page')) || 1;

    useEffect(() => {
        getPayments().then(data => {
            setAllPayments(data.filter((p: any) => p.allocated) as any);
            setLoading(false);
        });
    }, []);

    const filteredPayments = useMemo(() => {
        return allPayments
            .filter((payment: any) => {
                if (filterStatus === 'allocated') return payment.allocated;
                if (filterStatus === 'unallocated') return !payment.allocated;
                return true;
            })
            .filter((payment: any) => {
                if (!searchTerm.trim()) return true;
                const lowerCaseSearchTerm = searchTerm.toLowerCase();
                return (
                    payment.studentName.toLowerCase().includes(lowerCaseSearchTerm) ||
                    (payment.studentNumber && payment.studentNumber.toLowerCase().includes(lowerCaseSearchTerm))
                );
            });
    }, [allPayments, searchTerm, filterStatus]);

     if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-6xl mx-auto">
                <PageSkeleton />
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto space-y-8">
            <div className="mb-4">
                <BackButton />
            </div>
            
            <AllocationHistoryList
                title="Allocation History"
                description="A detailed log of how payments have been allocated to specific courses."
                icon={<History className="h-6 w-6" />}
                payments={filteredPayments}
                emptyMessage="No payments have been allocated yet."
                initialPage={currentPage}
                itemsPerPage={itemsPerPage}
            />
        </div>
    );
}

export default function AllocationHistoryPage() {
    return (
        <div className="p-4 md:p-8">
            <Suspense fallback={<PageSkeleton />}>
                <AllocationHistoryContent />
            </Suspense>
        </div>
    );
}

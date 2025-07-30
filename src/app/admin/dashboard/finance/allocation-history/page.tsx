
'use client';

import { useState, useEffect, useMemo } from 'react';
import { getPayments } from '../actions';
import AllocationHistoryList from '@/components/admin/allocation-history-list';
import BackButton from '@/components/admin/back-button';
import { History, Search } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
}

export default function AllocationHistoryPage() {
    const [allPayments, setAllPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        getPayments().then(data => {
            setAllPayments(data.filter((p: any) => p.allocated) as any);
            setLoading(false);
        });
    }, []);

    const filteredPayments = useMemo(() => {
        if (!searchTerm.trim()) {
            return allPayments;
        }
        const lowerCaseSearchTerm = searchTerm.toLowerCase();
        return allPayments.filter((payment: any) =>
            payment.studentName.toLowerCase().includes(lowerCaseSearchTerm) ||
            (payment.studentNumber && payment.studentNumber.toLowerCase().includes(lowerCaseSearchTerm))
        );
    }, [allPayments, searchTerm]);

    if (loading) {
        return (
             <div className="p-4 md:p-8 max-w-6xl mx-auto">
                <PageSkeleton />
            </div>
        );
    }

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
                    payments={filteredPayments}
                    emptyMessage="No payments have been allocated yet."
                >
                    <div className="relative flex-grow">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Search by student name or number..."
                            className="pl-8 w-full sm:w-1/2 md:w-1/3"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </AllocationHistoryList>
            </div>
        </div>
    );
}

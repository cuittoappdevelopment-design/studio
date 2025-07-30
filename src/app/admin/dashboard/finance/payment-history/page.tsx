
'use client';

import { useState, useEffect, useMemo } from 'react';
import { getPayments, type Payment } from '../actions';
import PaymentHistoryList from '@/components/admin/payment-history-list';
import BackButton from '@/components/admin/back-button';
import { Landmark, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-24" />
            <Card>
                <CardHeader>
                    <Skeleton className="h-7 w-1/2" />
                    <Skeleton className="h-5 w-3/4 mt-2" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}

export default function PaymentHistoryPage() {
    const [allPayments, setAllPayments] = useState<Payment[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<'all' | 'allocated' | 'unallocated'>('all');

    useEffect(() => {
        getPayments().then(data => {
            setAllPayments(data.filter(p => p.amount > 0));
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
                
                <PaymentHistoryList
                    title="Payment History"
                    description="A record of all payments received. Unallocated payments can be allocated from here."
                    icon={<Landmark className="h-6 w-6" />}
                    payments={filteredPayments}
                >
                    <div className="flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-grow">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Search by student name or number..."
                                className="pl-8 w-full"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                         <div className="flex items-center gap-2">
                             <Label htmlFor="status-filter" className="text-sm">Status:</Label>
                             <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value as any)}>
                                 <SelectTrigger id="status-filter" className="w-[180px]">
                                     <SelectValue />
                                 </SelectTrigger>
                                 <SelectContent>
                                     <SelectItem value="all">All</SelectItem>
                                     <SelectItem value="allocated">Allocated</SelectItem>
                                     <SelectItem value="unallocated">Unallocated</SelectItem>
                                 </SelectContent>
                             </Select>
                        </div>
                    </div>
                </PaymentHistoryList>
            </div>
        </div>
    );
}

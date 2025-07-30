
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PlusCircle, History, Landmark, Undo2, MinusCircle, Wallet, Search, ArrowRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function FinanceManagementPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<'all' | 'allocated' | 'unallocated'>('all');
    const [itemsPerPage, setItemsPerPage] = useState('10');

    const buildQueryString = () => {
        const params = new URLSearchParams();
        if (searchTerm) {
            params.append('search', searchTerm);
        }
        if (filterStatus !== 'all') {
            params.append('status', filterStatus);
        }
        if (itemsPerPage !== '10') {
            params.append('per_page', itemsPerPage);
        }
        return params.toString();
    };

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
                        <CardDescription>Set optional filters below, then select a report to view.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                         <div className="p-4 border rounded-lg bg-muted/50 space-y-4">
                            <h4 className="font-semibold">Filter Criteria</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div className="relative flex-grow">
                                    <Label htmlFor="search-input">Search Student</Label>
                                    <Search className="absolute left-2.5 bottom-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="search-input"
                                        type="search"
                                        placeholder="Search by name or number..."
                                        className="pl-8 w-full mt-1"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                                <div className="flex-grow">
                                    <Label htmlFor="status-filter">Payment Status</Label>
                                    <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value as any)}>
                                        <SelectTrigger id="status-filter" className="w-full mt-1">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All</SelectItem>
                                            <SelectItem value="allocated">Allocated</SelectItem>
                                            <SelectItem value="unallocated">Unallocated</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex-grow">
                                    <Label htmlFor="items-per-page-filter">Items per Page</Label>
                                    <Select value={itemsPerPage} onValueChange={setItemsPerPage}>
                                        <SelectTrigger id="items-per-page-filter" className="w-full mt-1">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="10">10</SelectItem>
                                            <SelectItem value="25">25</SelectItem>
                                            <SelectItem value="50">50</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-4">
                            <Button asChild variant="outline">
                                <Link href={`/admin/dashboard/finance/payment-history?${buildQueryString()}`}>
                                    <Wallet className="mr-2 h-4 w-4" />
                                    Payment History
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                            <Button asChild variant="outline">
                                <Link href={`/admin/dashboard/finance/allocation-history?${buildQueryString()}`}>
                                    <History className="mr-2 h-4 w-4" />
                                    Allocation History
                                    <ArrowRight className="ml-2 h-4 w-4" />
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
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

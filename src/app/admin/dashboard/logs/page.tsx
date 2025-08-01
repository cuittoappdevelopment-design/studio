
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { getLogs, type LogEntry } from '@/lib/logger';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { History, ArrowLeft, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-44" />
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

export default function LogsPage() {
    const router = useRouter();
    const [allLogs, setAllLogs] = useState<(LogEntry & { id: string, timestamp: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterAction, setFilterAction] = useState('all');
    
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState('10');

    useEffect(() => {
        getLogs().then(data => {
            setAllLogs(data);
            setLoading(false);
        });
    }, []);

    const uniqueActions = useMemo(() => {
        const actions = new Set(allLogs.map(log => log.action));
        return Array.from(actions).sort();
    }, [allLogs]);

    const filteredLogs = useMemo(() => {
        return allLogs.filter(log => {
            const matchesAction = filterAction === 'all' || log.action === filterAction;
            const matchesSearch = searchTerm.trim() === '' || 
                                  log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                  (log.user.name && log.user.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                                  (log.user.email && log.user.email.toLowerCase().includes(searchTerm.toLowerCase()));
            return matchesAction && matchesSearch;
        });
    }, [allLogs, searchTerm, filterAction]);
    
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterAction, itemsPerPage]);

    const numItemsPerPage = itemsPerPage === 'all' ? filteredLogs.length : parseInt(itemsPerPage, 10);
    const totalPages = Math.ceil(filteredLogs.length / numItemsPerPage);
    const paginatedLogs = filteredLogs.slice((currentPage - 1) * numItemsPerPage, currentPage * numItemsPerPage);

    if (loading) {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-6xl mx-auto">
                    <PageSkeleton />
                </div>
            </div>
        );
    }
    
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Dashboard
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <History className="h-6 w-6" />
                            System Audit Log
                        </CardTitle>
                        <CardDescription>
                            A log of all significant actions performed within the application.
                        </CardDescription>
                         <div className="pt-4 flex flex-col md:flex-row gap-4">
                            <div className="relative flex-grow">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="search"
                                    placeholder="Search details or users..."
                                    className="pl-8"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <Select value={filterAction} onValueChange={setFilterAction}>
                                <SelectTrigger className="w-full md:w-[280px]">
                                    <SelectValue placeholder="Filter by action..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Actions</SelectItem>
                                    {uniqueActions.map(action => (
                                        <SelectItem key={action} value={action}>{action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Timestamp</TableHead>
                                    <TableHead>User</TableHead>
                                    <TableHead>Action</TableHead>
                                    <TableHead>Details</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedLogs.length > 0 ? (
                                    paginatedLogs.map((log) => (
                                        <TableRow key={log.id}>
                                            <TableCell className="whitespace-nowrap">
                                                {format(parseISO(log.timestamp), 'dd MMM yyyy, HH:mm:ss')}
                                            </TableCell>
                                            <TableCell>
                                                <div className="font-medium">{log.user?.name || 'N/A'}</div>
                                                <div className="text-xs text-muted-foreground">{log.user?.email}</div>
                                            </TableCell>
                                            <TableCell>
                                                <span className="font-mono text-xs">{log.action}</span>
                                            </TableCell>
                                            <TableCell className="text-sm">{log.details}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center">
                                            No logs found matching your criteria.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                    <CardFooter className="flex items-center justify-between p-4 border-t">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>Rows per page:</span>
                            <Select value={itemsPerPage} onValueChange={setItemsPerPage}>
                                <SelectTrigger className="w-20 h-8">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="10">10</SelectItem>
                                    <SelectItem value="25">25</SelectItem>
                                    <SelectItem value="50">50</SelectItem>
                                    <SelectItem value="all">All</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="text-sm text-muted-foreground">
                                Page {currentPage} of {totalPages}
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={currentPage === totalPages}
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}

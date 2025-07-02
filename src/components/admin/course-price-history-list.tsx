'use client';

import type { CoursePrice } from '@/app/admin/dashboard/prices/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Clock, CheckCircle } from 'lucide-react';

export default function CoursePriceHistoryList({ prices }: { prices: CoursePrice[] }) {

    if (prices.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Price History</CardTitle>
                    <CardDescription>A record of all prices set for this course.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-12 text-muted-foreground">
                        <p>No prices have been set for this course yet.</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    let hasFoundActive = false;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Price History</CardTitle>
                <CardDescription>A record of all prices set for this course, sorted by most recent.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Price</TableHead>
                            <TableHead>Effective From</TableHead>
                            <TableHead>Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {prices.map((price) => {
                            const validFromDate = parseISO(price.validFrom);
                            const now = new Date();
                            const isActive = validFromDate <= now && !hasFoundActive;
                            
                            if (isActive) {
                                hasFoundActive = true;
                            }

                            return (
                                <TableRow key={price.id} className={isActive ? 'bg-secondary' : ''}>
                                    <TableCell className="font-mono font-semibold">
                                        {price.price.toFixed(2)}
                                    </TableCell>
                                    <TableCell>
                                        {format(validFromDate, 'dd MMM yyyy')}
                                    </TableCell>
                                    <TableCell>
                                        {isActive ? (
                                            <Badge>
                                                <CheckCircle className="mr-2 h-4 w-4" />
                                                Active
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline">
                                                <Clock className="mr-2 h-4 w-4" />
                                                {validFromDate <= now ? 'Archived' : 'Upcoming'}
                                            </Badge>
                                        )}
                                    </TableCell>
                                </TableRow>
                            )
                         })}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

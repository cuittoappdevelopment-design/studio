
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getDeductions, type MasterDeduction, deleteDeduction } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { ArrowLeft, PlusCircle, Pencil, Trash2, CheckCircle, Clock } from 'lucide-react';
import AddDeductionForm from '@/components/admin/settings/add-deduction-form';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/ui/badge';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <div className="mb-4">
                <Skeleton className="h-10 w-52" />
            </div>
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4 mt-2" />
            </div>
            <div className="grid md:grid-cols-2 gap-8 items-start">
                <Skeleton className="h-64 w-full" />
                <Skeleton className="h-80 w-full" />
            </div>
        </div>
    );
}

function AccessDeniedCard() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>
                    You do not have the required permissions to view this page. This feature is for administrators only.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground">If you believe you should have access, please contact your system administrator.</p>
            </CardContent>
        </Card>
    );
}

export default function ManageDeductionsPage() {
    const [deductions, setDeductions] = useState<MasterDeduction[]>([]);
    const [loading, setLoading] = useState(true);
    const [role, setRole] = useState<string | null>(null);
    const router = useRouter();
    const { toast } = useToast();

    const fetchDeductions = useCallback(async () => {
        setLoading(true);
        const fetchedDeductions = await getDeductions();
        setDeductions(fetchedDeductions);
        setLoading(false);
    }, []);

    useEffect(() => {
        const userRole = localStorage.getItem('loggedInUserRole');
        setRole(userRole);

        if (userRole === 'admin') {
            fetchDeductions();
        } else {
            setLoading(false);
        }
    }, [fetchDeductions]);

    const handleDelete = async (deductionId: string, deductionName: string) => {
        const result = await deleteDeduction(deductionId);
        if (result.error) {
            toast({ variant: "destructive", title: "Error", description: result.error });
        } else {
            toast({ title: "Success", description: result.message });
            fetchDeductions();
        }
    };


    if (loading) {
        return (
             <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <PageSkeleton />
                </div>
            </div>
        )
    }

    if (role !== 'admin') {
        return (
            <div className="p-4 md:p-8">
                <div className="max-w-4xl mx-auto">
                    <AccessDeniedCard />
                </div>
            </div>
        );
    }

    let hasFoundActive = false;

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                </div>
                
                <div>
                    <h1 className="text-3xl font-bold font-headline">Deduction Management</h1>
                    <p className="text-muted-foreground mt-1">
                        Create and manage predefined deduction types and their amounts.
                    </p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-8 items-start">
                    <AddDeductionForm onSuccess={fetchDeductions} />
                    
                    <Card>
                        <CardHeader>
                            <CardTitle>Deduction Types</CardTitle>
                            <CardDescription>A list of all available deductions.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Name</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                        <TableHead>Effective From</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {deductions.length > 0 ? (
                                        deductions.map((deduction) => {
                                            const validFromDate = parseISO(deduction.validFrom);
                                            const now = new Date();
                                            const isActive = validFromDate <= now && !hasFoundActive;
                                            if (isActive) hasFoundActive = true;

                                            return (
                                                <TableRow key={deduction.id} className={isActive ? 'bg-secondary' : ''}>
                                                    <TableCell className="font-medium">{deduction.name}</TableCell>
                                                    <TableCell className="text-right font-mono">R{deduction.amount.toFixed(2)}</TableCell>
                                                    <TableCell>{format(validFromDate, 'dd MMM yyyy')}</TableCell>
                                                    <TableCell>
                                                        {isActive ? (
                                                            <Badge><CheckCircle className="mr-2 h-4 w-4" />Active</Badge>
                                                        ) : (
                                                            <Badge variant="outline"><Clock className="mr-2 h-4 w-4" />{validFromDate <= now ? 'Archived' : 'Upcoming'}</Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Button asChild variant="outline" size="icon">
                                                                <Link href={`/admin/dashboard/settings/deductions/edit/${deduction.id}`}>
                                                                    <Pencil className="h-4 w-4" />
                                                                </Link>
                                                            </Button>
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <Button variant="outline" size="icon"><Trash2 className="h-4 w-4" /></Button>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent>
                                                                    <AlertDialogHeader>
                                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                                        <AlertDialogDescription>This will permanently delete the "{deduction.name}" deduction type.</AlertDialogDescription>
                                                                    </AlertDialogHeader>
                                                                    <AlertDialogFooter>
                                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                        <AlertDialogAction onClick={() => handleDelete(deduction.id, deduction.name)} className={cn(buttonVariants({ variant: "destructive" }))}>Delete</AlertDialogAction>
                                                                    </AlertDialogFooter>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={5} className="h-24 text-center">No deductions created yet.</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>

            </div>
        </div>
    );
}

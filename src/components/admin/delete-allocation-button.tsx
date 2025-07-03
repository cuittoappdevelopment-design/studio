
'use client';

import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button, buttonVariants } from '@/components/ui/button';
import { Loader2, Trash2 } from 'lucide-react';
import { deleteAllocation } from '@/app/admin/dashboard/finance/actions';
import { cn } from '@/lib/utils';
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

interface DeleteAllocationButtonProps {
    paymentId: string;
    allocationId: string;
    courseName: string;
}

export default function DeleteAllocationButton({ paymentId, allocationId, courseName }: DeleteAllocationButtonProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);

    const handleDelete = async () => {
        setLoading(true);
        const result = await deleteAllocation(paymentId, allocationId);
        setLoading(false);

        if (result.error) {
            toast({ variant: 'destructive', title: 'Deletion Failed', description: result.error });
        } else {
            toast({ title: 'Success', description: result.message });
        }
    };

    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="outline" size="icon">
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Delete Allocation</span>
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the allocation for "{courseName}". The payment may need to be re-allocated.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleDelete}
                        disabled={loading}
                        className={cn(buttonVariants({ variant: "destructive" }))}
                    >
                        {loading ? 'Deleting...' : 'Yes, delete allocation'}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

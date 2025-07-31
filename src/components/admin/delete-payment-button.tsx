
'use client';

import { useToast } from '@/hooks/use-toast';
import { Button, buttonVariants } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { deletePayment, type PaymentActionState } from '@/app/admin/dashboard/finance/actions';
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
import { useState } from 'react';

interface DeletePaymentButtonProps {
    paymentId: string;
    disabled?: boolean;
}

export default function DeletePaymentButton({ paymentId, disabled }: DeletePaymentButtonProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);

    const handleDelete = async () => {
        setLoading(true);
        const result: PaymentActionState = await deletePayment(paymentId);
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
                <Button variant="outline" size="sm" disabled={disabled}>
                    <Trash2 className="mr-1 h-4 w-4" /> Delete
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete this payment record.
                        <br/><br/>
                        A payment can only be deleted if it has <strong>not been allocated</strong>.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleDelete}
                        disabled={loading}
                        className={cn(buttonVariants({ variant: "destructive" }))}
                    >
                        {loading ? 'Deleting...' : 'Yes, delete payment'}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

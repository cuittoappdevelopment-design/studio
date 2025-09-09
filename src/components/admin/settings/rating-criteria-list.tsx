
'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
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
import { cn } from "@/lib/utils";
import type { MasterRatingCriterion } from "@/app/admin/dashboard/settings/ratings/actions";
import { deleteRatingCriterion } from "@/app/admin/dashboard/settings/ratings/actions";


type RatingCriteriaListProps = {
    criteria: MasterRatingCriterion[];
    onAction: () => void;
};

export default function RatingCriteriaList({ criteria, onAction }: RatingCriteriaListProps) {
    const { toast } = useToast();

    const handleDelete = async (id: string, name: string) => {
        const result = await deleteRatingCriterion(id);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        } else {
            toast({ title: 'Success', description: result.message });
            onAction();
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Master Rating Criteria</CardTitle>
                <CardDescription>All available rating criteria.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {criteria.length > 0 ? (
                            criteria.map((criterion) => (
                                <TableRow key={criterion.id}>
                                    <TableCell className="font-medium">{criterion.name}</TableCell>
                                    <TableCell className="text-muted-foreground">{criterion.description}</TableCell>
                                    <TableCell className="text-right">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>This will permanently delete the "{criterion.name}" criterion and all associated ratings.</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(criterion.id, criterion.name)} className={cn(buttonVariants({ variant: 'destructive' }))}>Delete</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                             <TableRow>
                                <TableCell colSpan={3} className="h-24 text-center">No criteria created yet.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

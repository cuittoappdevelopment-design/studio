'use client';

import { useState, useEffect, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Pencil, Save, Trash2, X } from 'lucide-react';
import { updateAssignmentInCourse, deleteAssignmentFromCourse } from '@/app/admin/dashboard/courses/actions';
import type { Assignment } from '@/app/admin/dashboard/courses/actions';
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
import { Progress } from '@/components/ui/progress';

function EditForm({ courseId, assignment, onDone }: { courseId: string, assignment: Assignment, onDone: () => void }) {
    const { pending } = useFormStatus();
    const updateAction = updateAssignmentInCourse.bind(null, courseId, assignment.id);
    const [state, formAction] = useActionState(updateAction, { message: null, error: null, errors: null, reset_form: false });
    const { toast } = useToast();

    useEffect(() => {
        if (!state) return;
        if (state.message) {
            toast({ title: 'Success', description: state.message });
            if (state.reset_form) {
                onDone();
            }
        }
        if (state.error) {
             toast({ variant: 'destructive', title: 'Error', description: state.error });
        }
    }, [state, toast, onDone]);
    
    return (
        <form action={formAction} className="flex items-center gap-2">
            <div className="flex flex-col">
                <Input
                    type="number"
                    name="weight"
                    defaultValue={assignment.weight}
                    className="h-9 w-24"
                    min="0"
                    max="100"
                    required
                />
                {state?.errors?.weight && <p className="text-xs text-destructive mt-1">{state.errors.weight[0]}</p>}
            </div>
            <Button type="submit" size="icon" className="h-9 w-9" disabled={pending}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                <span className="sr-only">Save</span>
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-9 w-9" onClick={onDone} disabled={pending}>
                <X className="h-4 w-4" />
                <span className="sr-only">Cancel</span>
            </Button>
        </form>
    );
}


export default function CourseAssignmentsList({ assignments, courseId }: { assignments: Assignment[]; courseId: string; }) {
    const [editingId, setEditingId] = useState<string | null>(null);
    const { toast } = useToast();
    const totalWeight = assignments.reduce((sum, a) => sum + a.weight, 0);

    const handleDelete = async (assignmentId: string, assignmentName: string) => {
        const result = await deleteAssignmentFromCourse(courseId, assignmentId);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Error deleting assignment', description: result.error });
        } else {
            toast({ title: 'Success', description: result.message || `"${assignmentName}" removed.` });
        }
    };

    if (!assignments || assignments.length === 0) {
        return <p className="text-sm text-muted-foreground">No assignments added yet.</p>;
    }

    return (
        <div className="space-y-4">
            <ul className="space-y-3">
                {assignments.map(assignment => (
                    <li key={assignment.id} className="flex justify-between items-center border-b pb-3 last:border-b-0 gap-2">
                        <div className="flex-grow">
                            <p className="font-medium">{assignment.name}</p>
                            <p className="text-sm text-muted-foreground">{assignment.description || 'No description'}</p>
                        </div>
                        <div className="flex-shrink-0">
                        {editingId === assignment.id ? (
                            <EditForm courseId={courseId} assignment={assignment} onDone={() => setEditingId(null)} />
                        ) : (
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-mono bg-muted px-3 py-1 rounded-md">{assignment.weight}%</span>
                                    <Button variant="outline" size="icon" onClick={() => setEditingId(assignment.id)}>
                                        <Pencil className="h-4 w-4" />
                                        <span className="sr-only">Edit weight</span>
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="outline" size="icon">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This will remove the assignment "{assignment.name}" from this course. This action cannot be undone.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction
                                                    onClick={() => handleDelete(assignment.id, assignment.name)}
                                                    className={cn(buttonVariants({ variant: "destructive" }))}
                                                >
                                                    Delete
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                        )}
                        </div>
                    </li>
                ))}
            </ul>
             <div className="pt-4 space-y-2">
                <div className="flex justify-between items-center font-medium">
                    <span>Total Weight</span>
                    <span className={cn(totalWeight !== 100 && 'text-destructive')}>{totalWeight}% / 100%</span>
                </div>
                <Progress value={totalWeight} className="h-2" />
                {totalWeight !== 100 && (
                     <p className="text-sm text-destructive text-right">The total weight must be exactly 100%.</p>
                )}
            </div>
        </div>
    );
}

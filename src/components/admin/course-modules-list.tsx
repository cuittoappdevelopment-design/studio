
'use client';

import { useToast } from '@/hooks/use-toast';
import { Button, buttonVariants } from '@/components/ui/button';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { deleteModuleFromCourse, reorderCourseModules } from '@/app/admin/dashboard/courses/actions';
import type { Module } from '@/app/admin/dashboard/courses/actions';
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
import { useRouter } from 'next/navigation';

export default function CourseModulesList({ modules, courseId }: { modules: Module[]; courseId: string; }) {
    const { toast } = useToast();
    const router = useRouter();

    const handleDelete = async (moduleId: string, moduleName: string) => {
        const result = await deleteModuleFromCourse(courseId, moduleId);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Error removing module', description: result.error });
        } else {
            toast({ title: 'Success', description: result.message || `"${moduleName}" removed.` });
            router.refresh();
        }
    };
    
    const handleReorder = async (moduleId: string, direction: 'up' | 'down') => {
        const result = await reorderCourseModules(courseId, moduleId, direction);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Error reordering module', description: result.error });
        } else {
            router.refresh();
        }
    };


    if (!modules || modules.length === 0) {
        return <p className="text-sm text-muted-foreground">No modules added yet.</p>;
    }

    return (
        <ul className="space-y-3">
            {modules.map((module, index) => (
                <li key={module.id} className="flex justify-between items-center border-b pb-3 last:border-b-0 gap-2">
                    <div className="flex-grow">
                        <p className="font-semibold">{index + 1}. {module.name}</p>
                    </div>
                    <div className="flex-shrink-0 flex items-center gap-2">
                        <div className="flex flex-col">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => handleReorder(module.id, 'up')}
                                disabled={index === 0}
                            >
                                <ArrowUp className="h-4 w-4" />
                                <span className="sr-only">Move Up</span>
                            </Button>
                             <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => handleReorder(module.id, 'down')}
                                disabled={index === modules.length - 1}
                            >
                                <ArrowDown className="h-4 w-4" />
                                <span className="sr-only">Move Down</span>
                            </Button>
                        </div>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="outline" size="icon">
                                    <Trash2 className="h-4 w-4" />
                                    <span className="sr-only">Remove module</span>
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will remove the module "{module.name}" from this course. This action cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={() => handleDelete(module.id, module.name)}
                                        className={cn(buttonVariants({ variant: "destructive" }))}
                                    >
                                        Remove
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </li>
            ))}
        </ul>
    );
}

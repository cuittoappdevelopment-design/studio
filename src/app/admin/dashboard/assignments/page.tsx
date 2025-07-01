'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { seedAssignments, getAssignments, deleteAssignment, type MasterAssignment } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ClipboardCheck, Pencil, PlusCircle, Trash2, ArrowLeft } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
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


export default function AssignmentManagementPage() {
  const [assignments, setAssignments] = useState<MasterAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const userRole = localStorage.getItem('loggedInUserRole');
    setRole(userRole);

    async function fetchData() {
      let fetchedAssignments = await getAssignments();
      if (fetchedAssignments.length === 0) {
        console.log('No assignments found. Seeding database...');
        await seedAssignments();
        fetchedAssignments = await getAssignments(); // Refetch after seeding
      }
      setAssignments(fetchedAssignments);
      setLoading(false);
    }
    fetchData();
  }, []);

  const canDelete = role === 'admin';
  const canEdit = role === 'admin' || role === 'supervisor';


  const handleDelete = async (assignmentId: string) => {
    const result = await deleteAssignment(assignmentId);

    if (result.error) {
      toast({
        variant: 'destructive',
        title: 'Deletion Failed',
        description: result.error,
      });
    } else {
      toast({
        title: 'Success',
        description: result.message,
      });
      setAssignments(current => current.filter(asn => asn.id !== assignmentId));
    }
  };
  
  const sortedAssignments = [...assignments].sort((a, b) => a.name.localeCompare(b.name));

  if (loading) {
      return (
          <div className="p-4 md:p-8">
              <div className="max-w-4xl mx-auto space-y-8">
                  <div>
                      <Skeleton className="h-9 w-1/2" />
                      <Skeleton className="h-5 w-3/4 mt-2" />
                  </div>
                  <Skeleton className="h-10 w-48" />
                  <Skeleton className="h-64 w-full" />
              </div>
          </div>
      );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
            <Button asChild variant="outline">
                <Link href="/admin/dashboard/courses">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Course Management
                </Link>
            </Button>
        </div>
        <div className="flex items-center justify-between mb-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Assignment Management</h1>
                <p className="text-muted-foreground mt-1">
                    A master list of all available assignments in the system.
                </p>
            </div>
            {canEdit && (
                <Button asChild>
                    <Link href="/admin/dashboard/assignments/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New Assignment
                    </Link>
                </Button>
            )}
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <ClipboardCheck className="h-6 w-6" />
                    Master Assignment List
                </CardTitle>
                <CardDescription>
                    This data is pre-populated. You can edit an assignment's details, add new ones, or delete unused ones.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead>Date Added</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedAssignments.length > 0 ? (
                            sortedAssignments.map(asn => (
                            <TableRow key={asn.id}>
                                <TableCell className="font-medium">{asn.name}</TableCell>
                                <TableCell>{asn.description || 'N/A'}</TableCell>
                                <TableCell>{asn.createdAt ? format(new Date(asn.createdAt), 'PPP') : 'N/A'}</TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end items-center gap-2">
                                        {canEdit && (
                                            <Button asChild variant="outline" size="icon">
                                                <Link href={`/admin/dashboard/assignments/${asn.id}/edit`}>
                                                    <Pencil className="h-4 w-4" />
                                                    <span className="sr-only">Edit Assignment</span>
                                                </Link>
                                            </Button>
                                        )}
                                        {canDelete && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="destructive" size="icon">
                                                        <Trash2 className="h-4 w-4" />
                                                        <span className="sr-only">Delete Assignment</span>
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This action cannot be undone. This will permanently delete the assignment "{asn.name}".
                                                        <br/><br/>
                                                        An assignment can only be deleted if it is <strong>not currently in use</strong> by any course.
                                                    </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction
                                                        onClick={() => handleDelete(asn.id)}
                                                        className={cn(buttonVariants({ variant: "destructive" }))}
                                                    >
                                                        Delete
                                                    </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                            ))
                        ) : (
                             <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                    No master assignments found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}


'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button, buttonVariants } from '@/components/ui/button';
import { Eye, Trash2, Loader2, Download } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { getSampleDocuments, deleteSampleDocument, type SampleDocument } from './actions';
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
import { cn } from '@/lib/utils';
import { Dialog, DialogClose } from '@/components/ui/dialog';
import { DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

export default function DocumentList() {
  const { toast } = useToast();
  const [documents, setDocuments] = useState<SampleDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  
  useEffect(() => {
    async function fetchDocs() {
      setLoading(true);
      const docs = await getSampleDocuments();
      setDocuments(docs);
      setLoading(false);
    }
    fetchDocs();
  }, []);

  const handleDelete = async (docId: string, docName: string) => {
    setLoadingId(docId);
    const result = await deleteSampleDocument(docId);
    setLoadingId(null);
    if (result.error) {
      toast({ variant: 'destructive', title: 'Deletion Failed', description: result.error });
    } else {
      toast({ title: 'Success', description: `Document "${docName}" deleted successfully.` });
      setDocuments(current => current.filter(d => d.id !== docId));
    }
  };

  const downloadFile = (fileDataUri: string, fileName: string) => {
    const link = document.createElement("a");
    link.href = fileDataUri;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Saved Documents</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </div>
            </CardContent>
        </Card>
    );
  }
  
  if (documents.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Saved Documents</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">No documents have been uploaded yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Saved Documents</CardTitle>
        <CardDescription>A list of all uploaded sample documents.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Document Name</TableHead>
              <TableHead>Date Added</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.map(doc => (
              <TableRow key={doc.id}>
                <TableCell className="font-medium">{doc.name}</TableCell>
                <TableCell>{format(parseISO(doc.createdAt), 'PPP')}</TableCell>
                <TableCell className="text-right">
                    <div className="flex justify-end items-center gap-2">
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline" size="icon">
                                    <Eye className="h-4 w-4" />
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl">
                                <DialogHeader>
                                    <DialogTitle>{doc.name}</DialogTitle>
                                </DialogHeader>
                                <div className="p-4 border rounded-md w-full h-[70vh] overflow-auto bg-muted">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={doc.fileDataUri} alt={`Preview of ${doc.name}`} className="w-full h-auto" />
                                </div>
                                <DialogFooter>
                                    <Button onClick={() => downloadFile(doc.fileDataUri, doc.name)}>
                                        <Download className="mr-2 h-4 w-4" />
                                        Download
                                    </Button>
                                    <DialogClose asChild>
                                        <Button type="button" variant="secondary">Close</Button>
                                    </DialogClose>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>

                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="outline" size="icon" disabled={loadingId === doc.id}>
                                    {loadingId === doc.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Trash2 className="h-4 w-4" />
                                    )}
                                    <span className="sr-only">Delete Document</span>
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will permanently delete the document "{doc.name}". This action cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={() => handleDelete(doc.id, doc.name)}
                                        className={cn(buttonVariants({ variant: "destructive" }))}
                                    >
                                        Delete
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

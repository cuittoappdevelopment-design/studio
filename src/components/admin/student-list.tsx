
'use client';

import { useState, useMemo, useEffect } from 'react';
import type { UserData } from '@/app/admin/dashboard/actions';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import Link from 'next/link';
import { Pencil, Search, Eye, Camera, ChevronLeft, ChevronRight, Trash2, Loader2, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, parseISO } from 'date-fns';
import { Checkbox } from '../ui/checkbox';
import { deleteSelectedStudents } from '@/app/admin/dashboard/actions';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

interface StudentListProps {
  students: UserData[];
  role: string | null;
  onDelete: () => void;
}

export default function StudentList({ students, role, onDelete }: StudentListProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [isIdViewVisible, setIsIdViewVisible] = useState(false);
  const [viewingImageUri, setViewingImageUri] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState([1]);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState('10');
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeletionUnlocked, setIsDeletionUnlocked] = useState(false);

  useEffect(() => {
    const checkLock = () => {
        setIsDeletionUnlocked(localStorage.getItem('isStudentDeletionUnlocked') === 'true');
    };
    checkLock();
    window.addEventListener('storage', checkLock);
    return () => window.removeEventListener('storage', checkLock);
  }, []);

  const filteredStudents = students.filter(student => {
    if (!searchTerm.trim()) {
      return true;
    }
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    return student.name.toLowerCase().includes(lowerCaseSearchTerm) ||
           student.email.toLowerCase().includes(lowerCaseSearchTerm) ||
           (student.studentNumber && student.studentNumber.toLowerCase().includes(lowerCaseSearchTerm));
  });
  
  const canEdit = role === 'admin' || role === 'supervisor';
  const canDelete = role === 'admin';

  const handleViewIdClick = (imageUri: string) => {
    setViewingImageUri(imageUri);
    setZoomLevel([1]);
    setIsIdViewVisible(true);
  };
  
  const numItemsPerPage = itemsPerPage === 'all' ? filteredStudents.length : parseInt(itemsPerPage, 10);
  const totalPages = Math.ceil(filteredStudents.length / numItemsPerPage);
  const paginatedStudents = filteredStudents.slice((currentPage - 1) * numItemsPerPage, currentPage * numItemsPerPage);

  const handleItemsPerPageChange = (value: string) => {
      setItemsPerPage(value);
      setCurrentPage(1);
  };

  const handleSelectStudent = (studentId: string, isSelected: boolean) => {
    setSelectedStudents(prev => {
        const newSet = new Set(prev);
        if (isSelected) {
            newSet.add(studentId);
        } else {
            newSet.delete(studentId);
        }
        return newSet;
    });
  };

  const handleSelectAll = (isChecked: boolean) => {
      if (isChecked) {
          setSelectedStudents(new Set(paginatedStudents.map(s => s.id)));
      } else {
          setSelectedStudents(new Set());
      }
  };
  
  const handleDeleteSelected = async () => {
    if (!canDelete || !isDeletionUnlocked) return;
    setIsDeleting(true);
    const result = await deleteSelectedStudents(Array.from(selectedStudents));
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
      setSelectedStudents(new Set());
      onDelete(); // Refresh student list from parent
    }
    // Re-lock the feature after use
    localStorage.removeItem('isStudentDeletionUnlocked');
    setIsDeletionUnlocked(false);
    setIsDeleting(false);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>All Students</CardTitle>
          <CardDescription>
            A list of all registered students. Use the search bar to filter the results.
          </CardDescription>
          <div className="relative pt-2">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                  type="search"
                  placeholder="Search students..."
                  className="pl-8 w-full sm:w-1/2 md:w-1/3"
                  value={searchTerm}
                  onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1); // Reset to first page on new search
                  }}
              />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                   <Checkbox
                        checked={paginatedStudents.length > 0 && selectedStudents.size === paginatedStudents.length}
                        onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                        aria-label="Select all students on this page"
                    />
                </TableHead>
                <TableHead className="w-[200px]">Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="w-[180px]">Student Number</TableHead>
                <TableHead className="w-[150px]">Date Created</TableHead>
                <TableHead className="w-[180px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedStudents.length > 0 ? (
                paginatedStudents.map((student) => (
                  <TableRow key={student.id} data-state={selectedStudents.has(student.id) && "selected"}>
                    <TableCell>
                        <Checkbox
                            checked={selectedStudents.has(student.id)}
                            onCheckedChange={(checked) => handleSelectStudent(student.id, Boolean(checked))}
                            aria-label={`Select student ${student.name}`}
                        />
                    </TableCell>
                    <TableCell className="font-medium">{student.name}</TableCell>
                    <TableCell>{student.email}</TableCell>
                    <TableCell>{student.studentNumber ?? 'N/A'}</TableCell>
                    <TableCell>{student.createdAt ? format(parseISO(student.createdAt), 'dd MMM yyyy') : 'N/A'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                          <Button asChild variant="outline" size="sm">
                              <Link href={`/admin/dashboard/students/${student.id}/view`}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  View
                              </Link>
                          </Button>
                          {canEdit && (
                            <Button asChild variant="outline" size="sm">
                                <Link href={`/admin/dashboard/students/${student.id}/edit`}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit
                                </Link>
                            </Button>
                          )}
                          {student.idPhotoDataUri && (
                            <Button variant="outline" size="icon" onClick={() => handleViewIdClick(student.idPhotoDataUri!)}>
                                <Camera className="h-4 w-4" />
                                <span className="sr-only">View ID Copy</span>
                            </Button>
                          )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    {searchTerm ? 'No students match your search.' : 'No students found.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
         <CardFooter className="flex flex-col sm:flex-row items-center justify-between p-4 border-t gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {canDelete && (
                    !isDeletionUnlocked ? (
                         <Button variant="destructive" size="sm" disabled>
                            <Lock className="mr-2 h-4 w-4" />
                            Delete Locked
                        </Button>
                    ) : (
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm" disabled={selectedStudents.size === 0 || isDeleting}>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Selected ({selectedStudents.size})
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action cannot be undone. This will permanently delete the {selectedStudents.size} selected student(s) and all of their associated data, including enrollments, results, and payments.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleDeleteSelected} className={cn(buttonVariants({ variant: "destructive" }))}>
                                        {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Yes, delete them
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    )
                )}
            </div>
            <div className="flex items-center gap-4">
                 <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>Rows per page:</span>
                    <Select value={itemsPerPage} onValueChange={handleItemsPerPageChange}>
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

       <Dialog open={isIdViewVisible} onOpenChange={setIsIdViewVisible}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Scanned ID Copy</DialogTitle>
                    <DialogDescription>
                        Review the scanned ID. Use the slider to zoom in and out.
                    </DialogDescription>
                </DialogHeader>
                <div className="p-4 border rounded-md w-full h-96 overflow-auto bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={viewingImageUri || ''}
                        alt="Scanned ID"
                        className="transition-transform duration-200 origin-top-left"
                        style={{ transform: `scale(${zoomLevel[0]})` }}
                    />
                </div>
                <DialogFooter className="sm:justify-start">
                    <div className="flex items-center gap-4 w-full">
                        <Label>Zoom</Label>
                        <Slider
                            defaultValue={[1]}
                            value={zoomLevel}
                            onValueChange={setZoomLevel}
                            min={0.5}
                            max={3}
                            step={0.1}
                        />
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </>
  );
}

'use client';

import { useState } from 'react';
import type { UserData } from '@/app/admin/dashboard/actions';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Pencil, Search, Eye } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface StudentListProps {
  students: UserData[];
  role: string | null;
}

export default function StudentList({ students, role }: StudentListProps) {
  const [searchTerm, setSearchTerm] = useState('');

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

  return (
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
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[200px]">Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="w-[180px]">Student Number</TableHead>
              <TableHead className="w-[150px]">Identity Number</TableHead>
              <TableHead className="w-[180px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStudents.length > 0 ? (
              filteredStudents.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-medium">{student.name}</TableCell>
                  <TableCell>{student.email}</TableCell>
                  <TableCell>{student.studentNumber ?? 'N/A'}</TableCell>
                  <TableCell>{student.identityNumber ?? 'N/A'}</TableCell>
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
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  {searchTerm ? 'No students match your search.' : 'No students found.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

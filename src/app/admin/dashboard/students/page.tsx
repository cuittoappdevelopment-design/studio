import StudentManagement from '@/components/admin/student-management';
import { getUsers } from '@/app/admin/dashboard/actions';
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
import { Pencil } from 'lucide-react';

export default async function StudentManagementPage() {
  const allUsers = await getUsers();
  const students = allUsers.filter(user => user.roles.includes('student'));

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold font-headline">Student Management</h1>
          <p className="text-muted-foreground mt-1">
            Add, view, and edit student records.
          </p>
        </div>
        
        <StudentManagement />

        <Card>
          <CardHeader>
            <CardTitle>All Students</CardTitle>
            <CardDescription>
              A list of all registered students in the system.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-[180px]">Student Number</TableHead>
                  <TableHead className="w-[150px]">Identity Number</TableHead>
                  <TableHead className="w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.length > 0 ? (
                  students.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className="font-medium">{student.name}</TableCell>
                      <TableCell>{student.email}</TableCell>
                      <TableCell>{student.studentNumber ?? 'N/A'}</TableCell>
                      <TableCell>{student.identityNumber ?? 'N/A'}</TableCell>
                      <TableCell>
                        <Button asChild variant="outline" size="icon">
                            <Link href={`/admin/dashboard/students/${student.id}/edit`}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Student</span>
                            </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      No students found.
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


'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUsers, UserData, addStudentRoleToUser, deleteGeneralUser } from '@/app/admin/dashboard/actions';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Building, Users, Pencil, PlusCircle, Loader2, Trash2 } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import Link from 'next/link';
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


type DisplayUser = {
    id: string; // react key
    docId: string; // firestore document id
    name: string;
    email: string;
    number?: string;
    userNumber?: string;
    identityNumber?: string;
    allRoles: Array<'admin' | 'student' | 'employee' | 'user' | 'supervisor' | 'admin_clerk'>;
    payrollNumber?: string;
};

function getRoleBadgeVariant(role: 'admin' | 'student' | 'employee' | 'user' | 'supervisor' | 'admin_clerk') {
    switch (role) {
        case 'admin':
            return 'default';
        case 'supervisor':
        case 'admin_clerk':
            return 'secondary';
        case 'employee':
            return 'secondary';
        case 'student':
        case 'user':
            return 'outline';
        default:
            return 'outline';
    }
}

function AddStudentRoleButton({ userId, userName, onRoleAdded }: { userId: string, userName: string, onRoleAdded: () => void }) {
    const { toast } = useToast();
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleMakeStudent = async () => {
        setLoading(true);
        const result = await addStudentRoleToUser(userId);
        setLoading(false);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        } else {
            toast({ title: 'Success', description: result.message });
            onRoleAdded();
            if (result.userId) {
                router.push(`/admin/dashboard/students/${result.userId}/edit`);
            }
        }
    };

    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Make Student
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This will add the 'student' role to "{userName}". You will be redirected to complete their student details.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleMakeStudent} disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Yes, make student
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

function DeleteGeneralUserButton({ userId, userName, onUserDeleted }: { userId: string, userName: string, onUserDeleted: () => void }) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);

    const handleDelete = async () => {
        setLoading(true);
        const result = await deleteGeneralUser(userId);
        setLoading(false);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        } else {
            toast({ title: 'Success', description: result.message });
            onUserDeleted();
        }
    };

    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="outline" size="icon">
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Delete User</span>
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the user "{userName}".
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleDelete}
                        disabled={loading}
                        className={cn(buttonVariants({ variant: "destructive" }))}
                    >
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Delete User
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}


export default function ViewUsersPage() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    const userList = await getUsers();
    setUsers(userList);
    setLoading(false);
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  const studentList: DisplayUser[] = [];
  const employeeList: DisplayUser[] = [];
  const generalUserList: DisplayUser[] = [];

  for (const user of users) {
    const isStudent = user.roles.includes('student');
    const isEmployee = user.roles.includes('employee');
    
    if (isStudent) {
      studentList.push({
        id: `${user.id}-student`,
        docId: user.id,
        name: user.name,
        email: user.email,
        number: user.studentNumber,
        identityNumber: user.identityNumber,
        allRoles: user.roles,
      });
    }
    if (isEmployee) {
      employeeList.push({
        id: `${user.id}-employee`,
        docId: user.id,
        name: user.name,
        email: user.email,
        number: user.employeeNumber,
        identityNumber: user.identityNumber,
        allRoles: user.roles,
        payrollNumber: user.payrollNumber,
      });
    }
    if (user.roles.includes('user') && !isStudent && !isEmployee) {
       generalUserList.push({
        id: user.id,
        docId: user.id,
        name: user.name,
        email: user.email,
        allRoles: ['user'],
        userNumber: user.userNumber,
       });
    }
  }

  if (loading) {
    return (
      <div className="p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <Skeleton className="h-12 w-1/3" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">User Overview</h1>
          <p className="text-muted-foreground mt-1">
            A detailed list of all registered users, separated by role.
          </p>
        </div>

        {/* Students Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-6 w-6" />
              Students
            </CardTitle>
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
                {studentList.length > 0 ? (
                  studentList.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.number ?? 'N/A'}</TableCell>
                      <TableCell>{user.identityNumber ?? 'N/A'}</TableCell>
                      <TableCell>
                        <Button asChild variant="outline" size="icon">
                            <Link href={`/admin/dashboard/students/${user.docId}/edit`}>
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

        {/* Employees Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <Building className="h-6 w-6" />
                Employees & Staff
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Emp. Number</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead className="w-[200px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employeeList.length > 0 ? (
                  employeeList.map((user) => {
                    const isAlreadyStudent = user.allRoles.includes('student');
                    return (
                        <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{user.number ?? 'N/A'}</TableCell>
                        <TableCell>
                            <div className="flex flex-wrap gap-1">
                            {user.allRoles.length > 0 ? user.allRoles.map((role) => (
                                <Badge 
                                key={role}
                                variant={getRoleBadgeVariant(role)}
                                className="capitalize"
                                >
                                {role.replace('_', ' ')}
                                </Badge>
                            )) : ( <Badge variant={getRoleBadgeVariant('employee')} className="capitalize">employee</Badge> )}
                            </div>
                        </TableCell>
                        <TableCell>
                           <div className="flex items-center gap-2">
                                <Button asChild variant="outline" size="icon">
                                    <Link href={`/admin/dashboard/employees/${user.docId}/edit`}>
                                        <Pencil className="h-4 w-4" />
                                        <span className="sr-only">Edit Employee</span>
                                    </Link>
                                </Button>
                                {!isAlreadyStudent && <AddStudentRoleButton userId={user.docId} userName={user.name} onRoleAdded={fetchUsers} />}
                            </div>
                        </TableCell>
                        </TableRow>
                    )
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      No employees or staff found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* General Users Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <Users className="h-6 w-6" />
                General Users
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-[180px]">User Number</TableHead>
                  <TableHead className="w-[180px]">Role</TableHead>
                   <TableHead className="w-[200px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {generalUserList.length > 0 ? (
                  generalUserList.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.userNumber ?? 'N/A'}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {user.allRoles.map((role) => (
                            <Badge 
                              key={role}
                              variant={getRoleBadgeVariant(role)}
                              className="capitalize"
                            >
                              {role}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                            <AddStudentRoleButton userId={user.docId} userName={user.name} onRoleAdded={fetchUsers} />
                            <DeleteGeneralUserButton userId={user.docId} userName={user.name} onUserDeleted={fetchUsers} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      No general users found.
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

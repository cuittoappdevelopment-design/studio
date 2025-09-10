
'use client';

import { useState, useEffect, useMemo, useActionState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getUsers, UserData, addStudentRoleToUser, deleteGeneralUser, addEmployeeRoleToUser } from '@/app/admin/dashboard/actions';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { User, Building, Users, Pencil, PlusCircle, Loader2, Trash2, Eye, Search, ChevronLeft, ChevronRight, MessageSquare } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Dialog, DialogTrigger, DialogHeader, DialogTitle, DialogDescription, DialogContent, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { createMessageThread } from '../messages/actions';
import { getUserProfileByEmail } from '@/app/dashboard/profile/actions';
import { getMessagingSettings, type MessagingSettings } from '../settings/messaging/actions';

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

function AddEmployeeRoleButton({ userId, userName, onRoleAdded }: { userId: string; userName: string; onRoleAdded: () => void }) {
    const { toast } = useToast();
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleMakeEmployee = async () => {
        setLoading(true);
        const result = await addEmployeeRoleToUser(userId);
        setLoading(false);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        } else {
            toast({ title: 'Success', description: result.message });
            onRoleAdded();
            if (result.userId) {
                router.push(`/admin/dashboard/employees/${result.userId}/edit`);
            }
        }
    };

    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Make Employee
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This will add the 'employee' role to "{userName}". You will be redirected to complete their employee details.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleMakeEmployee} disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Yes, make employee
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

function NewMessageButton({ student, admin }: { student: DisplayUser, admin: UserData | null }) {
    const router = useRouter();
    const { toast } = useToast();
    const [isOpen, setIsOpen] = useState(false);
    
    const initialState = { error: null, message: null, threadId: null };
    
    const createMessageThreadWithAdmin = createMessageThread.bind(null);
    const [state, formAction] = useActionState(createMessageThreadWithAdmin, initialState);

    useEffect(() => {
        if (state.message) {
            setIsOpen(false);
            toast({ title: 'Success', description: state.message });
            if (state.threadId) {
                router.push(`/admin/dashboard/messages/${state.threadId}`);
            }
        }
        if (state.error) {
            toast({ variant: 'destructive', title: 'Error', description: state.error });
        }
    }, [state, toast, router]);

    if (!admin) {
        return null;
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="icon">
                    <MessageSquare className="h-4 w-4" />
                    <span className="sr-only">Message Student</span>
                </Button>
            </DialogTrigger>
            <DialogContent>
                <form action={formAction}>
                    <DialogHeader>
                        <DialogTitle>Send Message to {student.name}</DialogTitle>
                        <DialogDescription>
                            This will start a new message thread that the student can view and reply to from their dashboard.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-4">
                        <input type="hidden" name="studentId" value={student.docId} />
                        <input type="hidden" name="studentName" value={student.name} />
                        <input type="hidden" name="adminId" value={admin.id} />
                        <input type="hidden" name="adminName" value={admin.name} />
                        <div className="space-y-2">
                            <Label htmlFor="subject">Subject</Label>
                            <Input id="subject" name="subject" required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="message">Message</Label>
                            <Textarea id="message" name="message" required />
                        </div>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="secondary">Cancel</Button></DialogClose>
                        <Button type="submit">Send Message</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

interface ViewUsersPageProps {
  messagingSettings: MessagingSettings | null;
}

export default function ViewUsersPage() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminUser, setAdminUser] = useState<UserData | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [messagingSettings, setMessagingSettings] = useState<MessagingSettings | null>(null);

  // Pagination state for each table
  const [studentPage, setStudentPage] = useState(1);
  const [employeePage, setEmployeePage] = useState(1);
  const [generalUserPage, setGeneralUserPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState('10');


  const fetchUsers = async () => {
    setLoading(true);
    const [userList, settings] = await Promise.all([
      getUsers(),
      getMessagingSettings()
    ]);
    setUsers(userList);
    setMessagingSettings(settings);
    setLoading(false);
  }

  useEffect(() => {
    fetchUsers();
    async function fetchAdmin() {
        const email = localStorage.getItem('loggedInUserEmail');
        if (email) {
            const admin = await getUserProfileByEmail(email);
            setAdminUser(admin);
        }
    }
    fetchAdmin();
  }, []);
  
  const filteredUsers = useMemo(() => {
      if (!searchTerm) return users;
      const lowerCaseSearchTerm = searchTerm.toLowerCase();
      return users.filter(user => 
          user.name.toLowerCase().includes(lowerCaseSearchTerm) ||
          user.email.toLowerCase().includes(lowerCaseSearchTerm) ||
          (user.studentNumber && user.studentNumber.toLowerCase().includes(lowerCaseSearchTerm)) ||
          (user.employeeNumber && user.employeeNumber.toLowerCase().includes(lowerCaseSearchTerm)) ||
          (user.userNumber && user.userNumber.toLowerCase().includes(lowerCaseSearchTerm)) ||
          (user.identityNumber && user.identityNumber.toLowerCase().includes(lowerCaseSearchTerm))
      );
  }, [searchTerm, users]);

  useEffect(() => {
    setStudentPage(1);
    setEmployeePage(1);
    setGeneralUserPage(1);
  }, [searchTerm, itemsPerPage]);

  const studentList: DisplayUser[] = [];
  const employeeList: DisplayUser[] = [];
  const generalUserList: DisplayUser[] = [];

  for (const user of filteredUsers) {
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

  const numItemsPerPage = itemsPerPage === 'all' ? Number.MAX_SAFE_INTEGER : parseInt(itemsPerPage, 10);
  
  const studentTotalPages = Math.ceil(studentList.length / numItemsPerPage);
  const employeeTotalPages = Math.ceil(employeeList.length / numItemsPerPage);
  const generalUserTotalPages = Math.ceil(generalUserList.length / numItemsPerPage);

  const paginatedStudents = studentList.slice((studentPage - 1) * numItemsPerPage, studentPage * numItemsPerPage);
  const paginatedEmployees = employeeList.slice((employeePage - 1) * numItemsPerPage, employeePage * numItemsPerPage);
  const paginatedGeneralUsers = generalUserList.slice((generalUserPage - 1) * numItemsPerPage, generalUserPage * numItemsPerPage);

  const isMessagingEnabled = messagingSettings?.status !== 'disabled';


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
        <div className="mb-4">
          <h1 className="text-3xl font-bold font-headline">User Overview</h1>
          <p className="text-muted-foreground mt-1">
            A detailed list of all registered users, separated by role.
          </p>
        </div>

        <Card>
            <CardHeader>
                <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="search"
                        placeholder="Search all users..."
                        className="pl-8 w-full sm:w-1/2 md:w-1/3"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </CardHeader>
        </Card>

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
                {paginatedStudents.length > 0 ? (
                  paginatedStudents.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.number ?? 'N/A'}</TableCell>
                      <TableCell>{user.identityNumber ?? 'N/A'}</TableCell>
                      <TableCell>
                          <div className="flex items-center gap-2">
                            <Button asChild variant="outline" size="icon">
                                <Link href={`/admin/dashboard/students/${user.docId}/view`}>
                                    <Eye className="h-4 w-4" />
                                    <span className="sr-only">View Student</span>
                                </Link>
                            </Button>
                            <Button asChild variant="outline" size="icon">
                                <Link href={`/admin/dashboard/students/${user.docId}/edit`}>
                                    <Pencil className="h-4 w-4" />
                                    <span className="sr-only">Edit Student</span>
                                </Link>
                            </Button>
                            {isMessagingEnabled && <NewMessageButton student={user} admin={adminUser} />}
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
           {studentTotalPages > 1 && (
            <CardFooter className="flex items-center justify-between p-4 border-t">
                <div className="text-sm text-muted-foreground">
                    Page {studentPage} of {studentTotalPages}
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={() => setStudentPage(prev => Math.max(prev - 1, 1))} disabled={studentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon" onClick={() => setStudentPage(prev => Math.min(prev + 1, studentTotalPages))} disabled={studentPage === studentTotalPages}><ChevronRight className="h-4 w-4" /></Button>
                </div>
            </CardFooter>
            )}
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
                {paginatedEmployees.length > 0 ? (
                  paginatedEmployees.map((user) => {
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
                      {searchTerm ? 'No employees match your search.' : 'No employees or staff found.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
           {employeeTotalPages > 1 && (
            <CardFooter className="flex items-center justify-between p-4 border-t">
                <div className="text-sm text-muted-foreground">
                    Page {employeePage} of {employeeTotalPages}
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={() => setEmployeePage(prev => Math.max(prev - 1, 1))} disabled={employeePage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon" onClick={() => setEmployeePage(prev => Math.min(prev + 1, employeeTotalPages))} disabled={employeePage === employeeTotalPages}><ChevronRight className="h-4 w-4" /></Button>
                </div>
            </CardFooter>
            )}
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
                {paginatedGeneralUsers.length > 0 ? (
                  paginatedGeneralUsers.map((user) => (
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
                            <AddEmployeeRoleButton userId={user.docId} userName={user.name} onRoleAdded={fetchUsers} />
                            <DeleteGeneralUserButton userId={user.docId} userName={user.name} onUserDeleted={fetchUsers} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      {searchTerm ? 'No users match your search.' : 'No general users found.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
           {generalUserTotalPages > 1 && (
            <CardFooter className="flex items-center justify-between p-4 border-t">
                <div className="text-sm text-muted-foreground">
                    Page {generalUserPage} of {generalUserTotalPages}
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={() => setGeneralUserPage(prev => Math.max(prev - 1, 1))} disabled={generalUserPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon" onClick={() => setGeneralUserPage(prev => Math.min(prev + 1, generalUserTotalPages))} disabled={generalUserTotalPages === generalUserTotalPages}><ChevronRight className="h-4 w-4" /></Button>
                </div>
            </CardFooter>
            )}
        </Card>

      </div>
    </div>
  );
}

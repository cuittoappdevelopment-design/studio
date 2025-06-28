
import { getUsers, UserData } from '@/app/admin/dashboard/actions';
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
import { User, Building } from 'lucide-react';

type DisplayUser = {
    id: string;
    name: string;
    email: string;
    number?: string;
    identityNumber?: string;
    allRoles: Array<'admin' | 'student' | 'employee'>;
    externalEmployeeNumber?: string;
};

function getRoleBadgeVariant(role: 'admin' | 'student' | 'employee') {
    switch (role) {
        case 'admin':
            return 'default';
        case 'employee':
            return 'secondary';
        case 'student':
            return 'outline';
        default:
            return 'outline';
    }
}

export default async function ViewUsersPage() {
  const users = await getUsers();

  const studentList: DisplayUser[] = [];
  const employeeList: DisplayUser[] = [];

  for (const user of users) {
    if (user.roles.includes('student')) {
      studentList.push({
        id: `${user.id}-student`,
        name: user.name,
        email: user.email,
        number: user.studentNumber,
        identityNumber: user.identityNumber,
        allRoles: ['student'],
      });
    }
    if (user.roles.includes('employee')) {
      employeeList.push({
        id: `${user.id}-employee`,
        name: user.name,
        email: user.email,
        number: user.employeeNumber,
        identityNumber: user.identityNumber,
        allRoles: user.roles.filter((role) => role !== 'student'),
        externalEmployeeNumber: user.externalEmployeeNumber,
      });
    }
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
                  <TableHead className="w-[180px]">All Roles</TableHead>
                  <TableHead className="w-[150px]">Identity Number</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {studentList.length > 0 ? (
                  studentList.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.number ?? 'N/A'}</TableCell>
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
                      <TableCell>{user.identityNumber ?? 'N/A'}</TableCell>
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
                Employees
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-[180px]">Employee Number</TableHead>
                  <TableHead className="w-[180px]">External Number</TableHead>
                  <TableHead className="w-[180px]">All Roles</TableHead>
                  <TableHead className="w-[150px]">Identity Number</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employeeList.length > 0 ? (
                  employeeList.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.number ?? 'N/A'}</TableCell>
                      <TableCell>{user.externalEmployeeNumber ?? 'N/A'}</TableCell>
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
                      <TableCell>{user.identityNumber ?? 'N/A'}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No employees found.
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

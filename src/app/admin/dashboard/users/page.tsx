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
import { Card, CardContent } from '@/components/ui/card';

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

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">User Overview</h1>
          <p className="text-muted-foreground mt-1">
            A list of all registered users in the system.
          </p>
        </div>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-[180px]">Roles</TableHead>
                  <TableHead className="w-[180px]">Student Number</TableHead>
                  <TableHead className="w-[180px]">Employee Number</TableHead>
                  <TableHead className="w-[150px]">Identity Number</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.length > 0 ? (
                  users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                            {user.roles.map((role) => (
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
                      <TableCell>{user.studentNumber ?? 'N/A'}</TableCell>
                      <TableCell>{user.employeeNumber ?? 'N/A'}</TableCell>
                      <TableCell>{user.identityNumber ?? 'N/A'}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No users found.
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

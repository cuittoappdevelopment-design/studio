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

type DisplayUser = {
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'student' | 'employee';
    number?: string;
    identityNumber?: string;
    allRoles: Array<'admin' | 'student' | 'employee'>;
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

  const displayUsers: DisplayUser[] = [];
  for (const user of users) {
    const rolesWithNumbers = user.roles.filter(r => r === 'student' || r === 'employee');
    
    if (rolesWithNumbers.length > 0) {
      rolesWithNumbers.forEach(role => {
        displayUsers.push({
          id: `${user.id}-${role}`,
          name: user.name,
          email: user.email,
          role: role as 'student' | 'employee',
          number: role === 'student' ? user.studentNumber : user.employeeNumber,
          identityNumber: user.identityNumber,
          allRoles: user.roles,
        });
      });
    } else {
      // User has no numbered roles, so show a single row for them.
      // This handles admins-only, or any other potential roles without numbers.
      displayUsers.push({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.roles.length > 0 ? user.roles[0] : 'N/A' as any, // Pick first role as primary display
        number: 'N/A',
        identityNumber: user.identityNumber,
        allRoles: user.roles,
      });
    }
  }


  return (
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">User Overview</h1>
          <p className="text-muted-foreground mt-1">
            A detailed list of all registered users and their roles in the system.
          </p>
        </div>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-[120px]">Primary Role</TableHead>
                  <TableHead className="w-[180px]">ID Number</TableHead>
                  <TableHead className="w-[180px]">All Roles</TableHead>
                  <TableHead className="w-[150px]">Identity Number</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayUsers.length > 0 ? (
                  displayUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                       <TableCell>
                         <Badge 
                            variant={getRoleBadgeVariant(user.role)}
                            className="capitalize"
                          >
                           {user.role}
                         </Badge>
                       </TableCell>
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

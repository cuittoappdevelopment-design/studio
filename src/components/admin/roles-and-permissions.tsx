'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Check, X, Users, Settings } from 'lucide-react';

const rolesAndPermissions = [
  {
    feature: 'Dashboard View',
    admin: true,
    supervisor: true,
    admin_clerk: true,
  },
  {
    feature: 'User Management (Add/Edit)',
    admin: true,
    supervisor: true,
    admin_clerk: true,
  },
  {
    feature: 'View All Users List',
    admin: true,
    supervisor: true,
    admin_clerk: true,
  },
  {
    feature: 'Employee Management',
    admin: true,
    supervisor: false,
    admin_clerk: false,
  },
  {
    feature: 'Course Management (Courses, Modules, Assignments)',
    admin: true,
    supervisor: true,
    admin_clerk: false,
  },
  {
    feature: 'Class Management (Scheduling & Enrollment)',
    admin: true,
    supervisor: true,
    admin_clerk: true,
  },
  {
    feature: 'Student Enrollment',
    admin: true,
    supervisor: true,
    admin_clerk: true,
  },
  {
    feature: 'Finance Management (Payments & Allocations)',
    admin: true,
    supervisor: false,
    admin_clerk: false,
  },
  {
    feature: 'Company Settings',
    admin: true,
    supervisor: false,
    admin_clerk: false,
  },
  {
    feature: 'Admin Settings (Danger Zone)',
    admin: true,
    supervisor: false,
    admin_clerk: false,
  },
];

const PermissionIcon = ({ allowed }: { allowed: boolean }) => {
    return allowed ? <Check className="h-5 w-5 text-green-600 mx-auto" /> : <X className="h-5 w-5 text-destructive mx-auto" />;
}

export default function RolesAndPermissions() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Users className="h-6 w-6" />
                    Roles &amp; Responsibilities
                </CardTitle>
                <CardDescription>
                    A breakdown of what each administrative role can access and manage within the system.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="font-semibold">Function / Feature</TableHead>
                            <TableHead className="text-center font-semibold">Admin</TableHead>
                            <TableHead className="text-center font-semibold">Supervisor</TableHead>
                            <TableHead className="text-center font-semibold">Admin Clerk</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rolesAndPermissions.map((permission) => (
                            <TableRow key={permission.feature}>
                                <TableCell className="font-medium">{permission.feature}</TableCell>
                                <TableCell className="text-center"><PermissionIcon allowed={permission.admin} /></TableCell>
                                <TableCell className="text-center"><PermissionIcon allowed={permission.supervisor} /></TableCell>
                                <TableCell className="text-center"><PermissionIcon allowed={permission.admin_clerk} /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

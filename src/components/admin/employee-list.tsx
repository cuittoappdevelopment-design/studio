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

interface EmployeeListProps {
  employees: UserData[];
  role: string | null;
}

export default function EmployeeList({ employees, role }: EmployeeListProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredEmployees = searchTerm 
    ? employees.filter(employee => 
        employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        employee.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (employee.employeeNumber && employee.employeeNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (employee.identityNumber && employee.identityNumber.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    : [];
  
  const canEdit = role === 'admin';

  return (
    <Card>
      <CardHeader>
        <CardTitle>View & Edit Employees</CardTitle>
        <CardDescription>
          Search for an employee by name, email, employee number, or identity number to view or edit their details.
        </CardDescription>
        <div className="relative pt-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
                type="search"
                placeholder="Search employees..."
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
              <TableHead className="w-[180px]">Employee Number</TableHead>
              <TableHead className="w-[150px]">Identity Number</TableHead>
              <TableHead className="w-[180px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {searchTerm && filteredEmployees.length > 0 ? (
              filteredEmployees.map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell className="font-medium">{employee.name}</TableCell>
                  <TableCell>{employee.email}</TableCell>
                  <TableCell>{employee.employeeNumber ?? 'N/A'}</TableCell>
                  <TableCell>{employee.identityNumber ?? 'N/A'}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href={`/admin/dashboard/employees/${employee.id}/view`}>
                                <Eye className="mr-2 h-4 w-4" />
                                View
                            </Link>
                        </Button>
                        {canEdit && (
                          <Button asChild variant="outline" size="sm">
                              <Link href={`/admin/dashboard/employees/${employee.id}/edit`}>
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
                  {searchTerm ? 'No employees match your search.' : 'Enter a search term to find employees.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

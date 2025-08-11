

'use client';

import { useState, useEffect, useCallback } from 'react';
import StudentManagement from '@/components/admin/student-management';
import { getUsers, type UserData } from '@/app/admin/dashboard/actions';
import StudentList from '@/components/admin/student-list';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Users, UserPlus } from 'lucide-react';
import { getCurrentPsiraReportPrice, type PsiraReportPrice } from '../psira-prices/actions';

export default function StudentManagementPage() {
  const [role, setRole] = useState<string | null>(null);
  const [students, setStudents] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPsiraPrice, setCurrentPsiraPrice] = useState<PsiraReportPrice | null>(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    const [allUsers, psiraPrice] = await Promise.all([
        getUsers(),
        getCurrentPsiraReportPrice()
    ]);
    setStudents(allUsers.filter(user => user.roles.includes('student')));
    setCurrentPsiraPrice(psiraPrice);
    setLoading(false);
  }, []);
  
  useEffect(() => {
    const userRole = localStorage.getItem('loggedInUserRole');
    setRole(userRole);
    fetchStudents();
  }, [fetchStudents]);


  if (loading && students.length === 0) {
      return (
          <div className="p-4 md:p-8">
              <div className="max-w-4xl mx-auto space-y-8">
                  <div>
                      <Skeleton className="h-9 w-1/2" />
                      <Skeleton className="h-5 w-3/4 mt-2" />
                  </div>
                  <Skeleton className="h-10 w-48" />
                  <Skeleton className="h-64 w-full" />
              </div>
          </div>
      )
  }

  const canAdd = role === 'admin' || role === 'supervisor' || role === 'admin_clerk';

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold font-headline">Student Management</h1>
          <p className="text-muted-foreground mt-1">
            Add, view, and edit student records.
          </p>
        </div>
        
        <div className="flex flex-wrap items-start gap-2">
            {canAdd && <StudentManagement onStudentAdded={fetchStudents} currentPsiraPrice={currentPsiraPrice} />}
            <Button asChild variant="outline">
                <Link href="/admin/dashboard/enrollment">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Student Enrollment
                </Link>
            </Button>
            <Button asChild variant="outline">
                <Link href="/admin/dashboard/classes">
                    <Users className="mr-2 h-4 w-4" />
                    Manage Classes
                </Link>
            </Button>
        </div>

        <StudentList students={students} role={role} onDelete={fetchStudents} />
      </div>
    </div>
  );
}

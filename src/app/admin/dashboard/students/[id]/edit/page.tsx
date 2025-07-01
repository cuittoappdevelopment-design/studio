'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { getStudentById } from './actions';
import EditStudentForm from '@/components/admin/edit-student-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import type { UserData } from '@/app/admin/dashboard/actions';

function PageSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-10 w-48" />
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-1/3" />
                    <Skeleton className="h-4 w-2/3 mt-2" />
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                     <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

function AccessDeniedCard() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>
                    You do not have the required permissions to perform this action.
                </CardDescription>
            </CardHeader>
            <CardContent>
                 <Button asChild variant="outline">
                    <Link href="/admin/dashboard/students">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Student Management
                    </Link>
                </Button>
            </CardContent>
        </Card>
    );
}

export default function EditStudentPage() {
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const [role, setRole] = useState<string | null>(null);
  const [student, setStudent] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userRole = localStorage.getItem('loggedInUserRole');
    setRole(userRole);
  }, []);

  useEffect(() => {
    if (role === null) return;
    
    setLoading(true);
    if (id && (role === 'admin' || role === 'supervisor')) {
      getStudentById(id).then(data => {
        setStudent(data);
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, [id, role]);


  if (loading) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <PageSkeleton />
            </div>
        </div>
    )
  }

  const canEdit = role === 'admin' || role === 'supervisor';

  if (!canEdit) {
     return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <AccessDeniedCard />
            </div>
        </div>
    );
  }
  
  if (!student) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <Card>
                    <CardHeader>
                        <CardTitle>Student Not Found</CardTitle>
                        <CardDescription>
                            The student you are trying to edit does not exist.
                        </CardDescription>
                    </CardHeader>
                     <CardContent>
                        <Button asChild variant="outline">
                            <Link href="/admin/dashboard/students">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Student Management
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
            <Button asChild variant="outline">
                <Link href="/admin/dashboard/students">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Student Management
                </Link>
            </Button>
        </div>
        <EditStudentForm student={student} />
      </div>
    </div>
  );
}

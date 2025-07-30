'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import RolesAndPermissions from '@/components/admin/roles-and-permissions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getPermissions, type PermissionsData } from '../actions';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-40" />
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-1/3" />
                    <Skeleton className="h-4 w-2/3" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-64 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}

export default function RolesAndResponsibilitiesPage() {
  const router = useRouter();
  const [permissionsData, setPermissionsData] = useState<PermissionsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPermissions().then(data => {
      setPermissionsData(data);
      setLoading(false);
    });
  }, []);

  if (loading) {
      return (
          <div className="p-4 md:p-8 max-w-4xl mx-auto">
              <PageSkeleton />
          </div>
      )
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="mb-4">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Roles & Responsibilities</CardTitle>
                <CardDescription>
                    A breakdown of what each administrative role can access and manage within the system. Click on a field to edit it.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {permissionsData && <RolesAndPermissions initialPermissions={permissionsData.permissions} />}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

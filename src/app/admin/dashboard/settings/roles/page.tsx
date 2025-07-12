import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import RolesAndPermissions from '@/components/admin/roles-and-permissions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function RolesAndResponsibilitiesPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="mb-4">
            <Button asChild variant="outline">
                <Link href="/admin/dashboard/settings">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Settings
                </Link>
            </Button>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Roles & Responsibilities</CardTitle>
                <CardDescription>
                    A breakdown of what each administrative role can access and manage within the system.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <RolesAndPermissions />
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

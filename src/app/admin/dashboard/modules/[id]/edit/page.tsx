import { getModuleById } from '../../actions';
import EditModuleForm from '@/components/admin/edit-module-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default async function EditModulePage({ params }: { params: { id: string } }) {
  const module = await getModuleById(params.id);

  if (!module) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <Card>
                    <CardHeader>
                        <CardTitle>Module Not Found</CardTitle>
                        <CardDescription>
                            The module you are trying to edit does not exist.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild variant="outline">
                            <Link href="/admin/dashboard/modules">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Module Management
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
                <Link href="/admin/dashboard/modules">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Module Management
                </Link>
            </Button>
        </div>
        <EditModuleForm module={module} />
      </div>
    </div>
  );
}

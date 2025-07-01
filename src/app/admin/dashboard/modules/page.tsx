import Link from 'next/link';
import { seedModules, getModules, type MasterModule } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from '@/components/ui/badge';
import { BookMarked, CheckCircle, XCircle, Pencil, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';

async function seedDataIfNeeded() {
  let modules = await getModules();
  if (modules.length === 0) {
    console.log('No modules found. Seeding database...');
    await seedModules();
    modules = await getModules(); // Refetch after seeding
  }
  return modules;
}


export default async function ModuleManagementPage() {
  const modules = await seedDataIfNeeded();

  // Sort by creation date, newest first. Fallback for older data.
  modules.sort((a, b) => {
    if (a.createdAt && b.createdAt) {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (a.createdAt) return -1;
    if (b.createdAt) return 1;
    return 0;
  });

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Module Management</h1>
                <p className="text-muted-foreground mt-1">
                    A master list of all available modules in the system.
                </p>
            </div>
            <Button asChild>
                <Link href="/admin/dashboard/modules/new">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add New Module
                </Link>
            </Button>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <BookMarked className="h-6 w-6" />
                    Master Module List
                </CardTitle>
                <CardDescription>
                    This data is pre-populated. You can edit a module's description and status, or add a new one.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Course Code</TableHead>
                            <TableHead>Module Description</TableHead>
                            <TableHead>Date Added</TableHead>
                            <TableHead className="text-center">Active</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {modules.length > 0 ? (
                            modules.map(mod => (
                            <TableRow key={mod.id}>
                                <TableCell className="font-mono">{mod.courseCode}</TableCell>
                                <TableCell>{mod.description}</TableCell>
                                <TableCell>{mod.createdAt ? format(new Date(mod.createdAt), 'PPP') : 'N/A'}</TableCell>
                                <TableCell className="text-center">
                                    {mod.active ? (
                                        <Badge variant="default" className="bg-green-600 hover:bg-green-700">
                                            <CheckCircle className="mr-2 h-4 w-4" /> Yes
                                        </Badge>
                                    ) : (
                                        <Badge variant="destructive">
                                            <XCircle className="mr-2 h-4 w-4" /> No
                                        </Badge>
                                    )}
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button asChild variant="outline" size="icon">
                                        <Link href={`/admin/dashboard/modules/${mod.id}/edit`}>
                                            <Pencil className="h-4 w-4" />
                                            <span className="sr-only">Edit Module</span>
                                        </Link>
                                    </Button>
                                </TableCell>
                            </TableRow>
                            ))
                        ) : (
                             <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">
                                    No modules found. The database might be empty.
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

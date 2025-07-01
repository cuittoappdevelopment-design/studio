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
import { BookMarked, CheckCircle, XCircle } from 'lucide-react';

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

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Module Management</h1>
          <p className="text-muted-foreground mt-1">
            A master list of all available modules in the system.
          </p>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <BookMarked className="h-6 w-6" />
                    Master Module List
                </CardTitle>
                <CardDescription>
                    This data is pre-populated. Future updates will allow editing modules here.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Course Code</TableHead>
                            <TableHead>Module Description</TableHead>
                            <TableHead className="text-center">Active</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {modules.length > 0 ? (
                            modules.map(mod => (
                            <TableRow key={mod.id}>
                                <TableCell className="font-mono">{mod.courseCode}</TableCell>
                                <TableCell>{mod.description}</TableCell>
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
                            </TableRow>
                            ))
                        ) : (
                             <TableRow>
                                <TableCell colSpan={3} className="h-24 text-center">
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

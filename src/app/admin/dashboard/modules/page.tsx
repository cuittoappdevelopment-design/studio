
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { seedModules, getModules, type MasterModule, deleteModule, deactivateAllModules, activateAllModules, activateModulesByCourseCode, deactivateModulesByCourseCode } from './actions';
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
import { BookMarked, CheckCircle, XCircle, Pencil, PlusCircle, Search, Trash2, ArrowLeft } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';


export default function ModuleManagementPage() {
  const [modules, setModules] = useState<MasterModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchType, setSearchType] = useState<'partial' | 'full'>('partial');
  const [role, setRole] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchAllModules = async () => {
    let fetchedModules = await getModules();
    if (fetchedModules.length === 0) {
      console.log('No modules found. Seeding database...');
      await seedModules();
      fetchedModules = await getModules(); // Refetch after seeding
    }
    setModules(fetchedModules);
    setLoading(false);
  }

  useEffect(() => {
    const userRole = localStorage.getItem('loggedInUserRole');
    setRole(userRole);
    fetchAllModules();
  }, []);

  const canDelete = role === 'admin';

  const handleDelete = async (moduleId: string) => {
    const result = await deleteModule(moduleId);

    if (result.error) {
      toast({
        variant: 'destructive',
        title: 'Deletion Failed',
        description: result.error,
      });
    } else {
      toast({
        title: 'Success',
        description: result.message,
      });
      setModules(currentModules => currentModules.filter(mod => mod.id !== moduleId));
    }
  };

  const handleBulkAction = async (action: 'activateAll' | 'deactivateAll' | 'activateByCode' | 'deactivateByCode') => {
    let result;
    switch(action) {
      case 'activateAll':
        result = await activateAllModules();
        break;
      case 'deactivateAll':
        result = await deactivateAllModules();
        break;
      case 'activateByCode':
        result = await activateModulesByCourseCode(searchTerm);
        break;
      case 'deactivateByCode':
        result = await deactivateModulesByCourseCode(searchTerm);
        break;
      default:
        return;
    }

    if (result.error) {
        toast({
            variant: 'destructive',
            title: 'Action Failed',
            description: result.error
        });
    } else {
        toast({
            title: 'Success',
            description: result.message
        });
        fetchAllModules(); // Refresh the list
    }
  }
  
  const sortedModules = [...modules].sort((a, b) => {
    const courseCodeCompare = a.courseCode.localeCompare(b.courseCode);
    if (courseCodeCompare !== 0) {
      return courseCodeCompare;
    }
    return a.description.localeCompare(b.description);
  });
  
  const filteredModules = sortedModules.filter(mod => {
    if (!searchTerm.trim()) {
        return true;
    }
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    const lowerCaseCourseCode = mod.courseCode.toLowerCase();

    if (searchType === 'full') {
        return lowerCaseCourseCode === lowerCaseSearchTerm;
    }
    
    return lowerCaseCourseCode.includes(lowerCaseSearchTerm);
  });

  if (loading) {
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
      );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
            <Button asChild variant="outline">
                <Link href="/admin/dashboard/courses">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Course Management
                </Link>
            </Button>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            <div>
                <h1 className="text-3xl font-bold font-headline">Module Management</h1>
                <p className="text-muted-foreground mt-1">
                    A master list of all available modules in the system.
                </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                 <Button asChild>
                    <Link href="/admin/dashboard/modules/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New Module
                    </Link>
                </Button>
            </div>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <BookMarked className="h-6 w-6" />
                    Master Module List
                </CardTitle>
                <CardDescription>
                    This data is pre-populated. You can edit a module's description and status, add a new one, or search by code.
                </CardDescription>
                 <div className="pt-2 space-y-4">
                    <div className="flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-grow">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Search by course code..."
                                className="pl-8 w-full"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <RadioGroup 
                            defaultValue="partial" 
                            onValueChange={(value) => setSearchType(value as 'partial' | 'full')}
                            className="flex items-center gap-4"
                        >
                            <Label>Search type:</Label>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="partial" id="r1" />
                                <Label htmlFor="r1" className="cursor-pointer">Partial Match</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="full" id="r2" />
                                <Label htmlFor="r2" className="cursor-pointer">Full Match</Label>
                            </div>
                        </RadioGroup>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="secondary" size="sm" disabled={!searchTerm.trim()}>Activate by Code</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will activate all modules with the code "{searchTerm}". This cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleBulkAction('activateByCode')}>Yes, activate</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                         <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm" disabled={!searchTerm.trim()}>Deactivate by Code</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will deactivate all modules with the code "{searchTerm}". This cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleBulkAction('deactivateByCode')}>Yes, deactivate</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                         <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="secondary" size="sm">Activate All</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action will set ALL master modules to 'active'.
                                        This cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleBulkAction('activateAll')}>Yes, activate all</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                         <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm">Deactivate All</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action will set ALL master modules to 'inactive'.
                                        This cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleBulkAction('deactivateAll')}>Yes, deactivate all</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </div>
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
                        {filteredModules.length > 0 ? (
                            filteredModules.map(mod => (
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
                                    <div className="flex justify-end items-center gap-2">
                                        <Button asChild variant="outline" size="icon">
                                            <Link href={`/admin/dashboard/modules/${mod.id}/edit`}>
                                                <Pencil className="h-4 w-4" />
                                                <span className="sr-only">Edit Module</span>
                                            </Link>
                                        </Button>
                                        {canDelete && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="outline" size="icon">
                                                        <Trash2 className="h-4 w-4" />
                                                        <span className="sr-only">Delete Module</span>
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This action cannot be undone. This will permanently delete the module "{mod.description}".
                                                        <br/><br/>
                                                        A module can only be deleted if it is <strong>inactive</strong> and <strong>not currently in use</strong> by any course.
                                                    </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction
                                                        onClick={() => handleDelete(mod.id)}
                                                        className={cn(buttonVariants({ variant: "destructive" }))}
                                                    >
                                                        Delete
                                                    </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                            ))
                        ) : (
                             <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">
                                    {searchTerm ? 'No modules match your search.' : 'No modules found.'}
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

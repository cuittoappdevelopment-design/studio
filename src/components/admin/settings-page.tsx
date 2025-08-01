

'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, AlertCircle, CheckCircle, Trash2, ChevronDown, History } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
} from '@/components/ui/alert-dialog';
import { clearSelectedData, type DataClearState } from '@/app/admin/dashboard/actions';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible';
import { Separator } from '../ui/separator';
import LogSettingsForm from './settings/log-settings-form';

const dataCategories = [
    { 
        id: 'user_data', 
        label: 'User Data',
        description: 'Manage all user-related information.',
        subcategories: [
            { id: 'students', label: 'Students', description: 'Deletes all users with the student role.'},
            { id: 'employees', label: 'Employees', description: 'Deletes all users with the employee role.'},
            { id: 'general_users', label: 'General Users', description: 'Deletes users with only the "user" role.'}
        ]
    },
    { 
        id: 'course_data', 
        label: 'Course Management Data',
        description: 'Manage all course creation and pricing data.',
        subcategories: [
            { id: 'courses', label: 'Courses', description: 'Deletes all created courses and their attached modules/assignments.' },
            { id: 'master_modules', label: 'Master Modules', description: 'Deletes all master module templates.' },
            { id: 'master_assignments', label: 'Master Assignments', description: 'Deletes all master assignment templates.' },
            { id: 'course_prices', label: 'Course Prices', description: 'Deletes the price history for all courses.' },
            { id: 'psira_prices', label: 'PSIRA Prices', description: 'Deletes the price history for PSIRA reports.' },
        ]
    },
    { 
        id: 'class_data', 
        label: 'Class & Result Data',
        description: 'Manage all class scheduling and student result data.',
        subcategories: [
            { id: 'classes', label: 'Classes', description: 'Deletes all scheduled classes and their enrollments.' },
            { id: 'class_results', label: 'Class Results', description: 'Deletes all captured module results for all classes.' },
        ]
    },
    { 
        id: 'other_data', 
        label: 'Other Data',
        description: 'Manage other types of application data.',
        subcategories: [
            { id: 'finance', label: 'Financial Data', description: 'Deletes all payment and allocation records.' },
            { id: 'company_details', label: 'Company Details', description: 'Deletes public company details (name, logo, etc.).' },
            { id: 'sample_documents', label: 'Sample Documents', description: 'Deletes all uploaded sample documents.' },
        ]
    },
];

function ClearDataSubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();

  return (
    <AlertDialogAction asChild>
        <Button
            type="submit"
            variant="destructive"
            disabled={pending || disabled}
            className="w-full sm:w-auto"
        >
        {pending ? (
            <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Clearing Data...
            </>
        ) : (
            <>
                <Trash2 className="mr-2 h-4 w-4" />
                Yes, clear selected data
            </>
        )}
        </Button>
    </AlertDialogAction>
  );
}

const initialState: DataClearState = {
  message: null,
  error: null,
};

type SettingsPageProps = {
    isAdmin: boolean;
};

export default function SettingsPage({ isAdmin }: SettingsPageProps) {
  const [state, formAction] = useActionState(clearSelectedData, initialState);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());

  const handleCheckboxChange = (categoryId: string, checked: boolean) => {
    setSelectedCategories(prev => {
        const newSet = new Set(prev);
        if (checked) {
            newSet.add(categoryId);
        } else {
            newSet.delete(categoryId);
        }
        return newSet;
    });
  };
  
  const handleParentCheckboxChange = (category: typeof dataCategories[0], checked: boolean) => {
      setSelectedCategories(prev => {
        const newSet = new Set(prev);
        if (checked) {
            category.subcategories.forEach(sub => newSet.add(sub.id));
        } else {
            category.subcategories.forEach(sub => newSet.delete(sub.id));
        }
        return newSet;
      });
  };

  const isDevelopment = process.env.NODE_ENV === 'development';

  if (!isAdmin) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>
                    You do not have the required permissions to view this page. This feature is for administrators only.
                </CardDescription>
            </CardHeader>
             <CardContent>
                <p className="text-sm text-muted-foreground">If you believe you should have access, please contact your system administrator.</p>
            </CardContent>
        </Card>
    );
  }

  return (
    <div className="space-y-8">
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><History className="h-6 w-6" />Audit Log Settings</CardTitle>
                <CardDescription>
                    Select which actions should be recorded in the System Audit Log.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <LogSettingsForm />
            </CardContent>
        </Card>

        {isDevelopment ? (
            <Card className="border-destructive">
                <form action={formAction}>
                    <CardHeader>
                        <CardTitle className="text-destructive">Danger Zone</CardTitle>
                        <CardDescription>
                        Select the data categories you wish to permanently delete. This action is irreversible.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {state?.error && (
                            <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Error</AlertTitle>
                            <AlertDescription>{state.error}</AlertDescription>
                            </Alert>
                        )}
                        {state?.message && (
                            <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
                            <CheckCircle className="h-4 w-4" />
                            <AlertTitle>Success</AlertTitle>
                            <AlertDescription>{state.message}</AlertDescription>
                            </Alert>
                        )}

                        <div className="space-y-2">
                            {dataCategories.map(category => {
                                const areAllSubcategoriesSelected = category.subcategories.every(sub => selectedCategories.has(sub.id));
                                const isIndeterminate = !areAllSubcategoriesSelected && category.subcategories.some(sub => selectedCategories.has(sub.id));

                                return (
                                    <Collapsible key={category.id} className="space-y-2 border rounded-lg p-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <Checkbox 
                                                    id={category.id} 
                                                    checked={areAllSubcategoriesSelected}
                                                    onCheckedChange={(checked) => handleParentCheckboxChange(category, !!checked)}
                                                    aria-label={`Select all ${category.label}`}
                                                    data-state={isIndeterminate ? 'indeterminate' : (areAllSubcategoriesSelected ? 'checked' : 'unchecked')}
                                                />
                                                <div className="grid gap-1.5 leading-none">
                                                    <Label htmlFor={category.id} className="cursor-pointer font-semibold text-base">
                                                        {category.label}
                                                    </Label>
                                                    <p className="text-sm text-muted-foreground">
                                                        {category.description}
                                                    </p>
                                                </div>
                                            </div>
                                            <CollapsibleTrigger asChild>
                                                <Button variant="ghost" size="sm" className="w-9 p-0">
                                                    <ChevronDown className="h-4 w-4" />
                                                    <span className="sr-only">Toggle</span>
                                                </Button>
                                            </CollapsibleTrigger>
                                        </div>
                                        <CollapsibleContent className="space-y-3 pl-8 pt-2">
                                            {category.subcategories.map(subcategory => (
                                                <div key={subcategory.id} className="flex items-start space-x-3">
                                                    <Checkbox 
                                                        id={subcategory.id} 
                                                        name="categories"
                                                        value={subcategory.id}
                                                        checked={selectedCategories.has(subcategory.id)}
                                                        onCheckedChange={(checked) => handleCheckboxChange(subcategory.id, !!checked)}
                                                    />
                                                    <div className="grid gap-1.5 leading-none">
                                                        <Label htmlFor={subcategory.id} className="cursor-pointer font-normal">
                                                            {subcategory.label}
                                                        </Label>
                                                        <p className="text-sm text-muted-foreground">
                                                            {subcategory.description}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </CollapsibleContent>
                                    </Collapsible>
                                )
                            })}
                        </div>

                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" className="w-full sm:w-auto" disabled={selectedCategories.size === 0}>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Clear Selected Data ({selectedCategories.size})
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            You are about to permanently delete the selected data categories. This action cannot be undone. Please confirm you wish to proceed.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <ClearDataSubmitButton disabled={selectedCategories.size === 0} />
                                    </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </CardContent>
                </form>
            </Card>
        ) : (
            <Card>
                <CardHeader>
                    <CardTitle>Danger Zone Disabled</CardTitle>
                    <CardDescription>
                        For safety, destructive actions like clearing data are disabled in the production environment.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">This feature is only available when running the application in development mode.</p>
                </CardContent>
            </Card>
        )}
    </div>
  );
}

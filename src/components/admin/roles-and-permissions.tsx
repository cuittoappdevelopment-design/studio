
'use client';

import { useState, useEffect, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Save, PlusCircle, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import { updatePermissions, type PermissionsState } from '@/app/admin/dashboard/settings/actions';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

type Permission = {
  feature: string;
  admin: boolean;
  supervisor: boolean;
  admin_clerk: boolean;
};

const initialState: PermissionsState = { message: null, error: null };

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save Changes
        </>
      )}
    </Button>
  );
}

export default function RolesAndPermissions({ initialPermissions }: { initialPermissions: Permission[] }) {
  const [permissions, setPermissions] = useState<Permission[]>(initialPermissions);
  const [state, formAction] = useActionState(updatePermissions, initialState);

  useEffect(() => {
    // If a save is successful, we can optionally show a toast or rely on the alert
  }, [state]);

  const handleFeatureChange = (index: number, value: string) => {
    const newPermissions = [...permissions];
    newPermissions[index].feature = value;
    setPermissions(newPermissions);
  };

  const handlePermissionChange = (index: number, role: 'admin' | 'supervisor' | 'admin_clerk', value: boolean) => {
    const newPermissions = [...permissions];
    newPermissions[index][role] = value;
    setPermissions(newPermissions);
  };

  const addFeature = () => {
    setPermissions([
      ...permissions,
      { feature: 'New Feature', admin: false, supervisor: false, admin_clerk: false },
    ]);
  };

  const removeFeature = (index: number) => {
    const newPermissions = permissions.filter((_, i) => i !== index);
    setPermissions(newPermissions);
  };

  return (
    <form action={formAction}>
      {state.error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {state.message && (
        <Alert variant="default" className="mb-4 bg-green-50 border-green-200 text-green-800">
          <CheckCircle className="h-4 w-4" />
          <AlertTitle>Success</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <div className="max-h-[70vh] overflow-y-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-semibold">Function / Feature</TableHead>
              <TableHead className="text-center font-semibold">Admin</TableHead>
              <TableHead className="text-center font-semibold">Supervisor</TableHead>
              <TableHead className="text-center font-semibold">Admin Clerk</TableHead>
              <TableHead className="w-[50px]"> </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {permissions.map((permission, index) => (
              <TableRow key={index}>
                <TableCell>
                  <Input
                    type="text"
                    value={permission.feature}
                    onChange={(e) => handleFeatureChange(index, e.target.value)}
                    className="w-full"
                  />
                  <input
                    type="hidden"
                    name="permissions"
                    value={JSON.stringify(permission)}
                  />
                </TableCell>
                <TableCell className="text-center">
                  <Checkbox
                    checked={permission.admin}
                    onCheckedChange={(checked) => handlePermissionChange(index, 'admin', !!checked)}
                  />
                </TableCell>
                <TableCell className="text-center">
                  <Checkbox
                    checked={permission.supervisor}
                    onCheckedChange={(checked) => handlePermissionChange(index, 'supervisor', !!checked)}
                  />
                </TableCell>
                <TableCell className="text-center">
                  <Checkbox
                    checked={permission.admin_clerk}
                    onCheckedChange={(checked) => handlePermissionChange(index, 'admin_clerk', !!checked)}
                  />
                </TableCell>
                <TableCell>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeFeature(index)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between mt-4">
        <Button type="button" variant="outline" onClick={addFeature}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Feature
        </Button>
        <SubmitButton />
      </div>
    </form>
  );
}

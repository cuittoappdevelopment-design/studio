
'use client';

import { useState, useEffect, useActionState, useMemo } from 'react';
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
import { updatePermissions, type PermissionsState, type Permission } from '@/app/admin/dashboard/settings/actions';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { availableFeatures } from '@/lib/features';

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
  const [newFeatureName, setNewFeatureName] = useState('');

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
    if (!newFeatureName || permissions.some(p => p.feature === newFeatureName)) {
      // Prevent adding empty or duplicate features
      return;
    }
    setPermissions([
      ...permissions,
      { feature: newFeatureName, admin: false, supervisor: false, admin_clerk: false },
    ]);
    setNewFeatureName('');
  };

  const removeFeature = (index: number) => {
    const newPermissions = permissions.filter((_, i) => i !== index);
    setPermissions(newPermissions);
  };
  
  const allPossibleFeatures = useMemo(() => {
    const featureSet = new Set(availableFeatures.map(f => f.name));
    permissions.forEach(p => featureSet.add(p.feature));
    return Array.from(featureSet).map(name => ({ name }));
  }, [permissions]);

  const availableFeaturesToAdd = allPossibleFeatures.filter(
    (feature) => !permissions.some((p) => p.feature === feature.name)
  );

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
                    readOnly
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
        <div className="flex items-center gap-2">
            <Select value={newFeatureName} onValueChange={setNewFeatureName}>
                <SelectTrigger className="w-[250px]">
                    <SelectValue placeholder="Select a feature to add..." />
                </SelectTrigger>
                <SelectContent>
                    {availableFeaturesToAdd.map(feature => (
                        <SelectItem key={feature.name} value={feature.name}>
                            {feature.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Button type="button" variant="outline" onClick={addFeature} disabled={!newFeatureName}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Feature
            </Button>
        </div>
        <SubmitButton />
      </div>
    </form>
  );
}

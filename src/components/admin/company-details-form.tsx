
'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { saveCompanyDetails, type CompanyDetails, type CompanyDetailsState } from '@/app/admin/dashboard/company/actions';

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
          Save Details
        </>
      )}
    </Button>
  );
}

const initialState: CompanyDetailsState = {
  message: null,
  error: null,
};

type CompanyDetailsFormProps = {
    details: CompanyDetails | null;
};

export default function CompanyDetailsForm({ details }: CompanyDetailsFormProps) {
  const [state, formAction] = useActionState(saveCompanyDetails, initialState);
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Company Information</CardTitle>
        <CardDescription>
          Update your company's information. This will be displayed on public pages like the contact page.
        </CardDescription>
      </CardHeader>
      <form action={formAction}>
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
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="name">Company Name</Label>
                    <Input id="name" name="name" defaultValue={details?.name ?? ''} required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="appName">App Name</Label>
                    <Input id="appName" name="appName" defaultValue={details?.appName ?? ''} placeholder="Used across the app" />
                </div>
            </div>
             <div className="space-y-2">
                <Label htmlFor="logo">Company Logo</Label>
                <Input id="logo" name="logo" type="file" accept="image/*" />
                 <p className="text-sm text-muted-foreground">Upload a new logo file (e.g., PNG, JPG, SVG). Leave blank to keep the current logo. Max 2MB.</p>
                {details?.logoUrl && (
                    <div className="mt-4">
                        <p className="text-sm font-medium">Current Logo:</p>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={details.logoUrl} alt="Current company logo" className="mt-2 h-16 w-16 object-contain border p-1 rounded-md bg-white" />
                    </div>
                )}
            </div>
             <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea id="address" name="address" defaultValue={details?.address ?? ''} placeholder="123 Main St, Anytown, USA" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number 1</Label>
                    <Input id="phone" name="phone" type="tel" defaultValue={details?.phone ?? ''} placeholder="(123) 456-7890" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="phone2">Phone Number 2 (Optional)</Label>
                    <Input id="phone2" name="phone2" type="tel" defaultValue={details?.phone2 ?? ''} placeholder="(098) 765-4321" />
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp Number (Optional)</Label>
                <Input id="whatsapp" name="whatsapp" type="tel" defaultValue={details?.whatsapp ?? ''} placeholder="+1234567890" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="email">Contact Email</Label>
                    <Input id="email" name="email" type="email" defaultValue={details?.email ?? ''} placeholder="contact@company.com" />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="website">Website URL</Label>
                    <Input id="website" name="website" type="url" defaultValue={details?.website ?? ''} placeholder="https://company.com" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 <div className="space-y-2">
                    <Label htmlFor="registrationNumber">Company Reg. Number</Label>
                    <Input id="registrationNumber" name="registrationNumber" defaultValue={details?.registrationNumber ?? ''} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="psiraRegistrationNumber">PSIRA Reg. Number</Label>
                    <Input id="psiraRegistrationNumber" name="psiraRegistrationNumber" defaultValue={details?.psiraRegistrationNumber ?? ''} />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="psiraTrainingNumber">PSIRA Training Number</Label>
                    <Input id="psiraTrainingNumber" name="psiraTrainingNumber" defaultValue={details?.psiraTrainingNumber ?? ''} />
                </div>
            </div>
        </CardContent>
        <CardFooter>
            <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  )
}

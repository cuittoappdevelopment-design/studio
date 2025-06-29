import { getCompanyDetails } from './actions';
import CompanyDetailsForm from '@/components/admin/company-details-form';
import { getAdminUser } from '@/app/admin/dashboard/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function CompanyDetailsPage() {
  const details = await getCompanyDetails();
  const adminUser = await getAdminUser();
  const isAdmin = adminUser?.roles.includes('admin') ?? false;

  if (!isAdmin) {
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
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
            </div>
        </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Company Settings</h1>
          <p className="text-muted-foreground mt-1">
            Add or update your company's public details.
          </p>
        </div>
        <CompanyDetailsForm details={details} />
      </div>
    </div>
  );
}

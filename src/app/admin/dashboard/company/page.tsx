'use server';

import { getCompanyDetails } from './actions';
import CompanyDetailsClientPage from '@/components/admin/company-details-client-page';

export default async function CompanyDetailsPage() {
  const details = await getCompanyDetails();
  
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Company Settings</h1>
          <p className="text-muted-foreground mt-1">
            Add or update your company's public details.
          </p>
        </div>
        <CompanyDetailsClientPage details={details} />
      </div>
    </div>
  );
}

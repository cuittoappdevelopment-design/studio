import { getCompanyDetails } from './company/actions';
import AdminDashboardClientLayout from './dashboard-layout';

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const companyDetails = await getCompanyDetails();
  
  return (
    <AdminDashboardClientLayout companyDetails={companyDetails}>
      {children}
    </AdminDashboardClientLayout>
  );
}

import { getCompanyDetails } from './company/actions';
import { getMessagingSettings, type MessagingSettings } from './settings/messaging/actions';
import { getPermissions, type Permission } from './settings/actions';
import AdminDashboardClientLayout from './dashboard-layout';

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [companyDetails, messagingSettings, permissionsData] = await Promise.all([
    getCompanyDetails(),
    getMessagingSettings(),
    getPermissions(),
  ]);
  
  return (
    <AdminDashboardClientLayout 
        companyDetails={companyDetails}
        messagingSettings={messagingSettings}
        permissions={permissionsData.permissions}
    >
      {children}
    </AdminDashboardClientLayout>
  );
}

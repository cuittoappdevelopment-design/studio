import { getCompanyDetails } from './company/actions';
import { getMessagingSettings, type MessagingSettings } from './settings/messaging/actions';
import AdminDashboardClientLayout from './dashboard-layout';

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [companyDetails, messagingSettings] = await Promise.all([
    getCompanyDetails(),
    getMessagingSettings(),
  ]);
  
  return (
    <AdminDashboardClientLayout 
        companyDetails={companyDetails}
        messagingSettings={messagingSettings}
    >
      {children}
    </AdminDashboardClientLayout>
  );
}

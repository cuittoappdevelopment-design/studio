

import { getMessagingSettings, type MessagingSettings } from "@/app/admin/dashboard/settings/messaging/actions";
import DashboardLayoutClient from "./dashboard-layout";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const messagingSettings = await getMessagingSettings();
  
  return (
    <DashboardLayoutClient messagingSettings={messagingSettings}>
      {children}
    </DashboardLayoutClient>
  );
}

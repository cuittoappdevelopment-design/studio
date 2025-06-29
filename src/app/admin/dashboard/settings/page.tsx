import SettingsPage from '@/components/admin/settings-page';
import { getAdminUser } from '@/app/admin/dashboard/actions';

export default async function AdminSettingsPage() {
  const adminUser = await getAdminUser();
  const isAdmin = adminUser?.roles.includes('admin') ?? false;

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Admin Settings</h1>
          <p className="text-muted-foreground mt-1">
            Manage application-wide settings and data.
          </p>
        </div>
        <SettingsPage isAdmin={isAdmin} />
      </div>
    </div>
  );
}

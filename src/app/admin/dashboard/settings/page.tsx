import SettingsPage from '@/components/admin/settings-page';

export default function AdminSettingsPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Admin Settings</h1>
          <p className="text-muted-foreground mt-1">
            Manage application-wide settings and data.
          </p>
        </div>
        <SettingsPage />
      </div>
    </div>
  );
}

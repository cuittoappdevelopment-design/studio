import UserManagement from '@/components/admin/user-management';

export default function AdminDashboardPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold font-headline">Admin Panel</h1>
            <p className="text-muted-foreground mt-1">
              Manage users in the system.
            </p>
          </div>
          <UserManagement />
        </div>
      </main>
    </div>
  );
}

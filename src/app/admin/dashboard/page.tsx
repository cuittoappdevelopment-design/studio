
'use server';

import DashboardView from '@/components/admin/dashboard-view';

export default async function AdminDashboardPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-headline">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          An overview of your institution's activities.
        </p>
      </div>
      <DashboardView />
    </div>
  );
}

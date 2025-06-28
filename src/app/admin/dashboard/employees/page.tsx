import EmployeeManagement from '@/components/admin/employee-management';

export default function EmployeeManagementPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold font-headline">Employee Management</h1>
            <p className="text-muted-foreground mt-1">
              Add new employees to the system.
            </p>
          </div>
          <EmployeeManagement />
        </div>
      </main>
    </div>
  );
}

import StudentManagement from '@/components/admin/student-management';

export default function StudentManagementPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold font-headline">Student Management</h1>
            <p className="text-muted-foreground mt-1">
              Add new students to the system.
            </p>
          </div>
          <StudentManagement />
        </div>
      </main>
    </div>
  );
}

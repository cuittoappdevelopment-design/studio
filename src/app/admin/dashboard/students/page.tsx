import StudentManagement from '@/components/admin/student-management';
import { getUsers } from '@/app/admin/dashboard/actions';
import StudentList from '@/components/admin/student-list';

export default async function StudentManagementPage() {
  const allUsers = await getUsers();
  const students = allUsers.filter(user => user.roles.includes('student'));

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold font-headline">Student Management</h1>
          <p className="text-muted-foreground mt-1">
            Add, view, and edit student records.
          </p>
        </div>
        
        <StudentManagement />

        <StudentList students={students} />
      </div>
    </div>
  );
}

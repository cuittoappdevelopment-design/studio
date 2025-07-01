import RollCallForm from '@/components/admin/roll-call-form';
import { getUsers } from '@/app/admin/dashboard/actions';
import { getTodaysRollCall } from './actions';

export default async function RollCallPage() {
  const allUsers = await getUsers();
  const students = allUsers.filter(user => user.roles.includes('student'));
  const todaysAttendance = await getTodaysRollCall();

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Class Management</h1>
          <p className="text-muted-foreground mt-1">
            Take student attendance for {today}. Future updates will include more class management features here.
          </p>
        </div>
        <RollCallForm students={students} todaysAttendance={todaysAttendance} />
      </div>
    </div>
  );
}

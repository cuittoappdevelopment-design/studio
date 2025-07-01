
'use server';

import { getUsers } from './actions';
import { getCourses } from './courses/actions';
import { getClasses } from './classes/actions';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Building, BookCopy, Presentation } from 'lucide-react';
import { isBefore, isAfter, parseISO, endOfDay } from 'date-fns';

export default async function AdminDashboardPage() {
  const allUsers = await getUsers();
  const courses = await getCourses();
  const classes = await getClasses();

  const totalStudents = allUsers.filter(u => u.roles.includes('student')).length;
  const totalEmployees = allUsers.filter(u => u.roles.includes('employee')).length;
  const totalCourses = courses.length;
  const activeClasses = classes.filter(c => {
      const now = new Date();
      if (!c.startDate || !c.endDate) return false;
      const start = parseISO(c.startDate);
      const end = endOfDay(parseISO(c.endDate));
      return !isBefore(now, start) && !isAfter(now, end);
  }).length;
  

  return (
    <div className="p-4 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-headline">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          An overview of your institution's activities.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Students
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStudents}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Employees
            </CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalEmployees}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Courses
            </CardTitle>
            <BookCopy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCourses}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Classes
            </CardTitle>
            <Presentation className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeClasses}</div>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}

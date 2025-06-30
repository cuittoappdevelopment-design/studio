import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function CourseManagementPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Course Management</h1>
          <p className="text-muted-foreground mt-1">
            Create, view, and manage courses.
          </p>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Coming Soon</CardTitle>
                <CardDescription>
                    This feature is under construction.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p>You will be able to manage your courses here.</p>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

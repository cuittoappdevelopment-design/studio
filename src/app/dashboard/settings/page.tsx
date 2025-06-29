import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-headline">Settings</h1>
          <p className="text-muted-foreground mt-1">
            Manage your account settings.
          </p>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Coming Soon</CardTitle>
                <CardDescription>
                    More settings and options will be available here in the future.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p>We're working on adding more features to this page!</p>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

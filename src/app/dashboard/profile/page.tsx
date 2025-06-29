import ProfileDisplay from '@/components/dashboard/profile-display';
import { getUserProfile } from './actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

export default async function ProfilePage() {
    const user = await getUserProfile();

    return (
        <div className="p-4 md:p-8">
             <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold font-headline">My Profile</h1>
                    <p className="text-muted-foreground mt-1">
                        View your personal information and roles.
                    </p>
                </div>
                {user ? (
                     <ProfileDisplay user={user} />
                ) : (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>Could not load user profile. There may be no student users in the system, or there was a database error.</AlertDescription>
                    </Alert>
                )}
            </div>
        </div>
    );
}

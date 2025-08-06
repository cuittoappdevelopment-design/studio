

'use client';

import { useState, useEffect } from 'react';
import { getUserProfileByEmail } from './actions';
import type { UserData } from '@/app/admin/dashboard/actions';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Building, Shield, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { format, parseISO } from 'date-fns';

function ProfileSkeleton() {
    return (
        <Card className="max-w-4xl mx-auto">
            <CardHeader>
                <div className="flex items-center gap-4">
                    <Skeleton className="h-16 w-16 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-48" />
                        <Skeleton className="h-5 w-64" />
                    </div>
                </div>
                    <div className="flex flex-wrap gap-2 pt-4">
                    <Skeleton className="h-8 w-24 rounded-full" />
                    </div>
            </CardHeader>
            <CardContent className="space-y-6 pt-2">
                 <Skeleton className="h-px w-full" />
                 <div className="space-y-4">
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-6 w-1/3" />
                 </div>
            </CardContent>
        </Card>
    )
}

function getRoleBadgeVariant(role: string) {
    switch (role) {
        case 'admin':
            return 'default';
        case 'supervisor':
        case 'admin_clerk':
            return 'secondary';
        case 'employee':
            return 'secondary';
        case 'student':
        case 'user':
            return 'outline';
        default:
            return 'outline';
    }
}

export default function ProfilePage() {
    const [user, setUser] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchUserData = async () => {
            const email = localStorage.getItem('loggedInUserEmail');
            if (!email) {
                setError('Could not identify the logged-in user. Please log in again.');
                setLoading(false);
                return;
            }

            try {
                const profile = await getUserProfileByEmail(email);
                if (!profile) {
                    setError('Could not find a profile for the logged-in user.');
                } else {
                    setUser(profile);
                }
            } catch (e) {
                setError('An error occurred while fetching your profile.');
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        fetchUserData();
    }, []);

    const isStudent = user?.roles.includes('student');
    const isEmployee = user?.roles.includes('employee');
    const isUserOnly = user?.roles.includes('user') && !isStudent && !isEmployee;


    return (
        <div className="p-4 md:p-8">
             <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold font-headline">Personal Information</h1>
                    <p className="text-muted-foreground mt-1">
                        View your personal information.
                    </p>
                </div>
                {loading && <ProfileSkeleton />}
                {error && !loading && (
                     <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}
                {!loading && !error && user && (
                    <Card className="max-w-4xl mx-auto">
                        <CardHeader>
                            <div className="flex items-center gap-4">
                                <div className="bg-primary text-primary-foreground rounded-full p-3">
                                    <User className="h-8 w-8" />
                                </div>
                                <div>
                                    <CardTitle className="text-3xl font-bold">{user.name}</CardTitle>
                                    <CardDescription>{user.email}</CardDescription>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2 pt-4">
                                {user.roles.map(role => (
                                    <Badge key={role} variant={getRoleBadgeVariant(role)} className="capitalize text-sm py-1 px-3">
                                        {role === 'admin' && <Shield className="mr-1.5 h-4 w-4" />}
                                        {role === 'supervisor' && <Shield className="mr-1.5 h-4 w-4" />}
                                        {role === 'admin_clerk' && <Shield className="mr-1.5 h-4 w-4" />}
                                        {role === 'employee' && <Building className="mr-1.5 h-4 w-4" />}
                                        {role === 'student' && <User className="mr-1.5 h-4 w-4" />}
                                        {role.replace('_', ' ')}
                                    </Badge>
                                ))}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-6 pt-2">

                            {(isStudent || isEmployee) && (
                                <div>
                                    <Separator className="my-4" />
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <Label className="text-muted-foreground">Identity Number</Label>
                                            <p className="font-medium text-lg">{user.identityNumber || 'N/A'}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-muted-foreground">Cell Number</Label>
                                            <p className="font-medium text-lg">{user.cellNumber || 'N/A'}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-muted-foreground">PSIRA Number</Label>
                                            <p className="font-medium text-lg">{user.psiraNumber || 'N/A'}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-muted-foreground">Date Created</Label>
                                            <p className="font-medium text-lg">{user.createdAt ? format(parseISO(user.createdAt), 'PPP') : 'N/A'}</p>
                                        </div>
                                    </div>
                                    <div className="space-y-1 mt-4">
                                        <Label className="text-muted-foreground">Address</Label>
                                        <p className="font-medium text-lg whitespace-pre-wrap">{user.address || 'N/A'}</p>
                                    </div>
                                </div>
                            )}
                            
                            {isUserOnly && (
                                <div>
                                    <Separator className="my-4" />
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <Label className="text-muted-foreground">System Number</Label>
                                            <p className="font-medium text-lg">{user.userNumber || 'N/A'}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-muted-foreground">Date Created</Label>
                                            <p className="font-medium text-lg">{user.createdAt ? format(parseISO(user.createdAt), 'PPP') : 'N/A'}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                            
                            {isStudent && (
                                <div>
                                    <Separator className="my-4" />
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <Label className="text-muted-foreground">Student Number</Label>
                                            <p className="font-medium text-lg">{user.studentNumber || 'N/A'}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        
                            {isEmployee && (
                                <div>
                                    <Separator className="my-4" />
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <Label className="text-muted-foreground">Employee Number</Label>
                                            <p className="font-medium text-lg">{user.employeeNumber || 'N/A'}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-muted-foreground">Payroll Number</Label>
                                            <p className="font-medium text-lg">{user.payrollNumber || 'N/A'}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}

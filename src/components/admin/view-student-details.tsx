'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import type { UserData } from '@/app/admin/dashboard/actions';
import { User } from 'lucide-react';
import { Separator } from '../ui/separator';

type ViewStudentDetailsProps = {
    student: UserData;
}

export default function ViewStudentDetails({ student }: ViewStudentDetailsProps) {
    return (
        <Card className="max-w-2xl mx-auto">
            <CardHeader>
                <div className="flex items-center gap-4">
                    <div className="bg-primary text-primary-foreground rounded-full p-3">
                        <User className="h-8 w-8" />
                    </div>
                    <div>
                        <CardTitle className="text-3xl font-bold">{student.name}</CardTitle>
                        <CardDescription>{student.email}</CardDescription>
                    </div>
                </div>
                 <div className="flex flex-wrap gap-2 pt-4">
                    <Badge variant="outline" className="capitalize text-sm py-1 px-3">
                        <User className="mr-1.5 h-4 w-4" />
                        Student
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-6 pt-2">
                <Separator className="my-4" />
                <h3 className="text-lg font-semibold mb-3">Student Information</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1">
                        <Label className="text-muted-foreground">Student Number</Label>
                        <p className="font-medium text-lg">{student.studentNumber || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-muted-foreground">Identity Number</Label>
                        <p className="font-medium text-lg">{student.identityNumber || 'N/A'}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

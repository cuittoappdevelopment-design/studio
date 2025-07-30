'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUsers, type UserData } from '../../actions';
import AddPaymentForm from '@/components/admin/add-payment-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-[500px] w-full" />
        </div>
    );
}

export default function NewPaymentPage() {
    const router = useRouter();
    const [students, setStudents] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchStudents() {
            setLoading(true);
            const allUsers = await getUsers();
            setStudents(allUsers.filter(user => user.roles.includes('student')));
            setLoading(false);
        }
        fetchStudents();
    }, []);

    if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <PageSkeleton />
            </div>
        )
    }
    
    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                </div>
                <AddPaymentForm students={students} />
            </div>
        </div>
    );
}

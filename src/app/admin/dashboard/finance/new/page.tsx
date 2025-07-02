'use server';

import { getUsers } from '../../actions';
import AddPaymentForm from '@/components/admin/add-payment-form';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default async function NewPaymentPage() {
    const allUsers = await getUsers();
    const students = allUsers.filter(user => user.roles.includes('student'));

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/finance">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Finance Management
                        </Link>
                    </Button>
                </div>
                <AddPaymentForm students={students} />
            </div>
        </div>
    );
}

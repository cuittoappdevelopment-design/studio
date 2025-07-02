'use server';

import { getPayments } from './actions';
import { getUsers } from '../actions';
import AddPaymentForm from '@/components/admin/add-payment-form';
import PaymentsList from '@/components/admin/payments-list';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getCourses } from '../courses/actions';

export default async function FinanceManagementPage() {
    const payments = await getPayments();
    const allUsers = await getUsers();
    const students = allUsers.filter(user => user.roles.includes('student'));
    const courses = await getCourses();

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Finance Management</h1>
                    <p className="text-muted-foreground mt-1">
                        Record and view student payments.
                    </p>
                </div>
                
                <AddPaymentForm students={students} courses={courses} />

                <PaymentsList payments={payments} />
            </div>
        </div>
    );
}

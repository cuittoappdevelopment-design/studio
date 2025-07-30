
'use server';

import { getUsers } from '../../actions';
import AddRefundForm from '@/components/admin/add-refund-form';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { getStudentCreditBalance } from '../actions';
import { getCurrentRefundDeduction } from '../../settings/refund-deductions/actions';

export default async function NewRefundPage() {
    const allUsers = await getUsers();
    const students = allUsers.filter(user => user.roles.includes('student'));
    
    // We fetch all balances here so the client component doesn't have to.
    const studentBalances = await Promise.all(
        students.map(async student => {
            const balance = await getStudentCreditBalance(student.id);
            return {
                studentId: student.id,
                creditBalance: balance,
            };
        })
    );
    
    // Filter for students who actually have a credit balance.
    const studentsWithCredit = students.filter(student => {
        const balanceInfo = studentBalances.find(b => b.studentId === student.id);
        return balanceInfo && balanceInfo.creditBalance > 0;
    });

    const studentCreditMap = new Map(studentBalances.map(item => [item.studentId, item.creditBalance]));
    
    const currentDeduction = await getCurrentRefundDeduction();
    const employees = allUsers.filter(user => user.roles.includes('employee'));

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
                <AddRefundForm 
                    students={studentsWithCredit} 
                    studentCreditMap={studentCreditMap}
                    employees={employees}
                    currentDeduction={currentDeduction}
                />
            </div>
        </div>
    );
}

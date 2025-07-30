
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUsers, type UserData } from '../../actions';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { getStudentCreditBalance } from '../actions';
import { getDeductions, type MasterDeduction } from '@/app/admin/dashboard/settings/deductions/actions';
import { Skeleton } from '@/components/ui/skeleton';
import ApplyDeductionForm from '@/components/admin/finance/apply-deduction-form';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-96 w-full" />
        </div>
    );
}

export default function ApplyDeductionPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [studentsWithCredit, setStudentsWithCredit] = useState<UserData[]>([]);
    const [studentCreditMap, setStudentCreditMap] = useState<Map<string, number>>(new Map());
    const [masterDeductions, setMasterDeductions] = useState<MasterDeduction[]>([]);
    const [employees, setEmployees] = useState<UserData[]>([]);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const [allUsers, deductions] = await Promise.all([
                getUsers(),
                getDeductions()
            ]);

            const students = allUsers.filter(user => user.roles.includes('student'));
            
            const studentBalances = await Promise.all(
                students.map(async student => {
                    const balance = await getStudentCreditBalance(student.id);
                    return { studentId: student.id, creditBalance: balance };
                })
            );
            
            const studentsWithCredit = students.filter(student => {
                const balanceInfo = studentBalances.find(b => b.studentId === student.id);
                return balanceInfo && balanceInfo.creditBalance > 0;
            });

            setStudentsWithCredit(studentsWithCredit);
            setStudentCreditMap(new Map(studentBalances.map(item => [item.studentId, item.creditBalance])));
            setMasterDeductions(deductions);
            setEmployees(allUsers.filter(user => user.roles.includes('employee')));
            
            setLoading(false);
        }
        fetchData();
    }, []);

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                </div>
                {loading ? <PageSkeleton /> : (
                    <ApplyDeductionForm
                        students={studentsWithCredit}
                        studentCreditMap={studentCreditMap}
                        employees={employees}
                        masterDeductions={masterDeductions}
                    />
                )}
            </div>
        </div>
    );
}


import { getClassById } from '../../actions';
import { getCompanyDetails } from '../../../company/actions';
import PsiraCoverPageComponent from '@/components/admin/psira-cover-page';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { getAllClassResults } from '../results/actions';
import { getUsers } from '../../../actions';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export default async function PsiraCoverPage({ params }: { params: { id: string }}) {
    if (!params.id) {
        return <div>Invalid class ID.</div>;
    }
    
    const classData = await getClassById(params.id);
    
    if (!classData) {
        return (
            <div className="p-4 md:p-8 max-w-7xl mx-auto">
                 <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/classes">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Class Management
                        </Link>
                    </Button>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>Class Not Found</CardTitle>
                    </CardHeader>
                </Card>
            </div>
        );
    }
    
    const [companyDetails, allResults, allUsers] = await Promise.all([
        getCompanyDetails(),
        getAllClassResults(),
        getUsers(),
    ]);

    const resultsForClass = allResults[classData.id] || {};
    
    const instructor = allUsers.find(u => u.id === classData.instructorId);
    
    // Find the manager - assuming the first user with an 'admin' role is the default manager
    const manager = allUsers.find(u => u.roles.includes('admin'));

    const calculatePassedCount = () => {
        let passedCount = 0;
        for (const student of classData.enrolledStudents) {
            const result = resultsForClass[student.studentId];
            if (result && result.modules) {
                const moduleResults = Object.values(result.modules);
                const passedAllModules = moduleResults.every(module => {
                    const finalMark = module.finalMark ?? 0;
                    const practicalMark = module.practicalMark ?? 0;
                    if (module.finalMark !== undefined && module.practicalMark !== undefined) {
                        return (finalMark + practicalMark) / 2 >= 60;
                    } else if (module.finalMark !== undefined) {
                        return finalMark >= 60;
                    } else if (module.practicalMark !== undefined) {
                        return practicalMark >= 60;
                    }
                    return false;
                });

                if (passedAllModules && moduleResults.length > 0) {
                    passedCount++;
                }
            }
        }
        return passedCount;
    };
    
    const numberPassed = calculatePassedCount();
    const numberFailed = classData.enrolledStudents.length - numberPassed;

    return (
        <div className="bg-muted/40 p-4 sm:p-8 print:bg-white">
            <div className="max-w-4xl mx-auto space-y-8">
                <PsiraCoverPageComponent
                    classData={classData}
                    companyDetails={companyDetails}
                    numberPassed={numberPassed}
                    numberFailed={numberFailed}
                    instructor={instructor}
                    manager={manager}
                />
            </div>
        </div>
    );
}


'use client';

import { useState } from 'react';
import StudentResultStatement from '@/components/admin/student-result-statement';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Printer } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { SavedResult } from '@/app/admin/dashboard/classes/[id]/results/actions';
import type { CompanyDetails } from '@/app/admin/dashboard/company/actions';

interface StudentResultsListProps {
    classData: ClassData;
    course: Course;
    companyDetails: CompanyDetails | null;
    savedResults: Record<string, SavedResult>;
    classModuleAverages: Record<string, number | null>;
    studentRanks: Map<string, number>;
    totalRankedStudents: number;
}

export default function StudentResultsList({
    classData,
    course,
    companyDetails,
    savedResults,
    classModuleAverages,
    studentRanks,
    totalRankedStudents
}: StudentResultsListProps) {
    const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
    const [printMode, setPrintMode] = useState<'all' | 'selected' | null>(null);

    const handleSelectStudent = (studentId: string, isSelected: boolean) => {
        setSelectedStudents(prev => {
            const newSet = new Set(prev);
            if (isSelected) {
                newSet.add(studentId);
            } else {
                newSet.delete(studentId);
            }
            return newSet;
        });
    };

    const handleSelectAll = (isChecked: boolean) => {
        if (isChecked) {
            const allStudentIds = new Set(classData.enrolledStudents.map(s => s.studentId));
            setSelectedStudents(allStudentIds);
        } else {
            setSelectedStudents(new Set());
        }
    };
    
    const handlePrint = (mode: 'all' | 'selected') => {
        setPrintMode(mode);
        setTimeout(() => {
            window.print();
        }, 100); 
    };
    
    const onAfterPrint = () => {
        setPrintMode(null);
    };

    // Attach afterprint event listener
    if (typeof window !== 'undefined') {
        window.onbeforeprint = () => {
            // This space intentionally left blank. onafterprint handles cleanup.
        };
        window.onafterprint = onAfterPrint;
    }

    const allStudentsHaveResults = classData.enrolledStudents.every(student => savedResults[student.studentId]);

    if (!allStudentsHaveResults) {
        return (
            <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                    Some students in this class do not have captured results. Please capture all results before generating statements.
                </CardContent>
            </Card>
        );
    }
    
    const isAllSelected = selectedStudents.size > 0 && selectedStudents.size === classData.enrolledStudents.length;

    return (
        <div className={cn(
            'space-y-8',
            printMode === 'all' && 'print-all',
            printMode === 'selected' && 'print-selected',
        )}>
            <div className="print:hidden space-y-4">
                <Card>
                    <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex items-center space-x-3">
                            <Checkbox
                                id="select-all"
                                checked={isAllSelected}
                                onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                            />
                            <Label htmlFor="select-all" className="font-semibold cursor-pointer">
                                Select All ({selectedStudents.size} / {classData.enrolledStudents.length})
                            </Label>
                        </div>
                        <div className="flex items-center gap-2 sm:ml-auto">
                            <Button onClick={() => handlePrint('all')}>
                                <Printer className="mr-2 h-4 w-4" />
                                Print All
                            </Button>
                            <Button
                                onClick={() => handlePrint('selected')}
                                disabled={selectedStudents.size === 0}
                            >
                                <Printer className="mr-2 h-4 w-4" />
                                Print Selected ({selectedStudents.size})
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
            {classData.enrolledStudents.map(student => {
                const studentResults = savedResults[student.studentId];
                if (!studentResults) return null;

                return (
                    <div
                        key={student.studentId}
                        className={cn(
                            'statement-container',
                            selectedStudents.has(student.studentId) && 'is-selected'
                        )}
                    >
                         <div className="flex items-center space-x-3 mb-2 print:hidden">
                            <Checkbox
                                id={`select-${student.studentId}`}
                                checked={selectedStudents.has(student.studentId)}
                                onCheckedChange={(checked) => handleSelectStudent(student.studentId, Boolean(checked))}
                            />
                            <Label htmlFor={`select-${student.studentId}`} className="font-medium text-lg cursor-pointer">
                               {student.studentName}
                            </Label>
                        </div>
                        <StudentResultStatement
                            student={student}
                            classData={classData}
                            course={course}
                            companyDetails={companyDetails}
                            studentResults={studentResults}
                            classModuleAverages={classModuleAverages}
                            studentRank={studentRanks.get(student.studentId)}
                            totalRankedStudents={totalRankedStudents}
                        />
                    </div>
                );
            })}
        </div>
    );
}

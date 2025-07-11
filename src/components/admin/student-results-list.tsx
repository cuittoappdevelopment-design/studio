
'use client';

import { useState } from 'react';
import StudentResultStatement from '@/components/admin/student-result-statement';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Printer, UserCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';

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

    const handleSelectAll = (isChecked: boolean) => {
        if (isChecked) {
            const allStudentIds = new Set(classData.enrolledStudents.map(s => s.studentId));
            setSelectedStudents(allStudentIds);
        } else {
            setSelectedStudents(new Set());
        }
    };
    
    const handlePrint = (mode: 'all' | 'selected') => {
        const statementsToPrint = document.querySelectorAll('.statement-container');
        let contentToPrint = '';
        
        statementsToPrint.forEach(statement => {
            const studentId = statement.getAttribute('data-student-id');
            const isSelected = selectedStudents.has(studentId || '');
            const shouldPrint = mode === 'all' || (mode === 'selected' && isSelected);
            
            if (shouldPrint) {
                // Add a wrapper with a page-break-after style for each statement
                contentToPrint += `<div style="page-break-after: always;">${statement.innerHTML}</div>`;
            }
        });
        
        if (!contentToPrint) {
            alert('No statements selected to print.');
            return;
        }

        const printWindow = window.open('', '_blank', 'height=800,width=1200');
        if (!printWindow) {
            alert('Please allow pop-ups for this website');
            return;
        }

        const styles = Array.from(document.styleSheets)
            .map(styleSheet => {
                try {
                    return Array.from(styleSheet.cssRules)
                        .map(rule => rule.cssText)
                        .join('');
                } catch (e) {
                    console.warn('Cannot read cross-origin stylesheet', e);
                    return '';
                }
            })
            .join('');

        const pageStyle = `@page { size: A4 portrait; margin: 1.5cm; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .print-hidden-in-child { display: none !important; } }`;

        printWindow.document.write('<html><head><title>Print Statements</title>');
        printWindow.document.write(`<style>${styles}${pageStyle}</style>`);
        printWindow.document.write('</head><body>');
        printWindow.document.write(contentToPrint);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    };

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
    
    return (
        <div className="space-y-8">
            <div className="space-y-4">
                <Card>
                    <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                         <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline"><UserCheck className="mr-2 h-4 w-4" />Select Students to Print ({selectedStudents.size})</Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                    <DialogTitle>Select Students</DialogTitle>
                                    <DialogDescription>
                                        Choose which student statements you would like to print.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-3 max-h-96 overflow-y-auto p-1">
                                    {classData.enrolledStudents.map(student => (
                                        <div key={student.id} className="flex items-center space-x-3 p-2 rounded-md hover:bg-muted">
                                             <Checkbox
                                                id={`select-dialog-${student.studentId}`}
                                                checked={selectedStudents.has(student.studentId)}
                                                onCheckedChange={(checked) => {
                                                    setSelectedStudents(prev => {
                                                        const newSet = new Set(prev);
                                                        if (checked) newSet.add(student.studentId);
                                                        else newSet.delete(student.studentId);
                                                        return newSet;
                                                    })
                                                }}
                                            />
                                            <Label htmlFor={`select-dialog-${student.studentId}`} className="font-normal cursor-pointer flex-1">
                                                {student.studentName} ({student.studentNumber})
                                            </Label>
                                        </div>
                                    ))}
                                </div>
                                <DialogFooter className="sm:justify-between">
                                     <div className="flex items-center gap-2">
                                        <Button variant="outline" size="sm" onClick={() => handleSelectAll(true)}>Select All</Button>
                                        <Button variant="outline" size="sm" onClick={() => handleSelectAll(false)}>Deselect All</Button>
                                    </div>
                                    <Button onClick={() => handlePrint('selected')} disabled={selectedStudents.size === 0}>
                                        <Printer className="mr-2 h-4 w-4" />
                                        Print Selected ({selectedStudents.size})
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                        <div className="flex items-center gap-2 sm:ml-auto">
                            <Button onClick={() => handlePrint('all')}>
                                <Printer className="mr-2 h-4 w-4" />
                                Print All Statements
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
                        data-student-id={student.studentId}
                        className='statement-container'
                    >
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

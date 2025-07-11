
'use client';

import { useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import Image from 'next/image';

import type { EnrolledStudent, ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { SavedResult } from '@/app/admin/dashboard/classes/[id]/results/actions';
import type { CompanyDetails } from '@/app/admin/dashboard/company/actions';
import { Separator } from '../ui/separator';

interface StudentResultStatementProps {
    student: EnrolledStudent;
    classData: ClassData;
    course: Course;
    companyDetails: CompanyDetails | null;
    studentResults: SavedResult;
    classModuleAverages: Record<string, number | null>;
    studentRank?: number;
    totalRankedStudents?: number;
}

const calculateModuleAverage = (finalMark?: number, practicalMark?: number): number | null => {
    const marks = [];
    if (finalMark !== undefined && finalMark !== null) marks.push(finalMark);
    if (practicalMark !== undefined && practicalMark !== null) marks.push(practicalMark);
    if (marks.length === 0) return null;
    const sum = marks.reduce((acc, mark) => acc + mark, 0);
    return sum / marks.length;
};

const calculateStudentAverage = (courseModules: Course['modules'], studentResults: SavedResult): number | null => {
    if (!courseModules || courseModules.length === 0) return null;
    const moduleAverages = courseModules.map(module => {
        const moduleResult = studentResults.modules[module.id];
        if (!moduleResult) return null;
        return calculateModuleAverage(moduleResult.finalMark, moduleResult.practicalMark);
    }).filter((avg): avg is number => avg !== null);

    if (moduleAverages.length === 0) return null;
    const sum = moduleAverages.reduce((acc, avg) => acc + avg, 0);
    return sum / moduleAverages.length;
};

export default function StudentResultStatement({ 
    student, 
    classData, 
    course, 
    companyDetails, 
    studentResults, 
    classModuleAverages,
    studentRank,
    totalRankedStudents,
}: StudentResultStatementProps) {
    const cardRef = useRef<HTMLDivElement>(null);
    const courseModules = course.modules || [];
    const studentOverallAverage = calculateStudentAverage(courseModules, studentResults);

    const handlePrint = () => {
        const printContent = cardRef.current?.innerHTML;
        if (!printContent) return;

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

        const pageStyle = `@page { size: A4 portrait; margin: 1.5cm; } @media print { .print-hidden-in-child { display: none !important; } }`;

        printWindow.document.write('<html><head><title>Print Statement</title>');
        printWindow.document.write(`<style>${styles}${pageStyle}</style>`);
        printWindow.document.write('</head><body>');
        printWindow.document.write(printContent);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    };


    return (
        <Card ref={cardRef} className="p-4 sm:p-8 bg-background">
            <header className="flex justify-between items-start mb-8">
                <div>
                    <h1 className="text-2xl font-bold font-headline">{companyDetails?.appName || 'Statement of Results'}</h1>
                    <p className="text-muted-foreground">{companyDetails?.name}</p>
                    <p className="text-xs text-muted-foreground">{companyDetails?.address}</p>
                </div>
                {companyDetails?.logoUrl && (
                    <Image src={companyDetails.logoUrl} alt="Company Logo" width={80} height={80} className="object-contain" />
                )}
            </header>

            <main>
                <h2 className="text-center text-xl font-semibold mb-6">STATEMENT OF RESULTS</h2>
                
                <div className="grid grid-cols-2 gap-x-8 gap-y-4 mb-8 text-sm">
                    <div><span className="font-semibold">Student Name:</span> {student.studentName}</div>
                    <div><span className="font-semibold">Student Number:</span> {student.studentNumber}</div>
                    <div><span className="font-semibold">Identity Number:</span> {student.identityNumber}</div>
                    <div><span className="font-semibold">Date Issued:</span> {format(new Date(), 'PPP')}</div>
                </div>

                <div className="border rounded-lg p-4">
                    <h3 className="font-semibold">Course Details</h3>
                    <Separator className="my-2" />
                    <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                        <div><span className="font-semibold">Course:</span> {course.name}</div>
                        <div><span className="font-semibold">Instructor:</span> {classData.instructorName}</div>
                        <div><span className="font-semibold">Class Code:</span> {classData.classCode}</div>
                        <div><span className="font-semibold">Dates:</span> {format(parseISO(classData.startDate), 'dd MMM yyyy')} - {format(parseISO(classData.endDate), 'dd MMM yyyy')}</div>
                    </div>
                </div>

                <div className="mt-8">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Module</TableHead>
                                <TableHead className="text-center">Final Mark</TableHead>
                                <TableHead className="text-center">Practical Mark</TableHead>
                                <TableHead className="text-center font-bold">Your Average</TableHead>
                                <TableHead className="text-center">Class Average</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {courseModules.map(module => {
                                const moduleResult = studentResults.modules[module.id];
                                const studentModuleAverage = calculateModuleAverage(moduleResult?.finalMark, moduleResult?.practicalMark);
                                const classModuleAverage = classModuleAverages[module.id];
                                
                                return (
                                    <TableRow key={module.id}>
                                        <TableCell className="font-medium">{module.name}</TableCell>
                                        <TableCell className="text-center font-mono">{moduleResult?.finalMark ?? '-'}</TableCell>
                                        <TableCell className="text-center font-mono">{moduleResult?.practicalMark ?? '-'}</TableCell>
                                        <TableCell className={cn("text-center font-mono font-bold", studentModuleAverage !== null && studentModuleAverage < 60 && "text-destructive")}>
                                            {studentModuleAverage !== null ? `${studentModuleAverage.toFixed(2)}%` : '-'}
                                        </TableCell>
                                        <TableCell className="text-center font-mono text-muted-foreground">
                                             {classModuleAverage !== null ? `${classModuleAverage.toFixed(2)}%` : '-'}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                        <TableFooter>
                            <TableRow className="bg-muted/50">
                                <TableCell colSpan={3} className="text-right font-bold text-lg">Final Course Result:</TableCell>
                                <TableCell colSpan={2} className={cn(
                                    "text-left font-mono font-bold text-lg",
                                    studentOverallAverage !== null && studentOverallAverage < 60 && "text-destructive"
                                )}>
                                    {studentOverallAverage !== null ? `${studentOverallAverage.toFixed(2)}%` : 'Incomplete'}
                                </TableCell>
                            </TableRow>
                             {studentRank && totalRankedStudents && totalRankedStudents > 0 ? (
                                <TableRow className="bg-muted/50">
                                    <TableCell colSpan={3} className="text-right font-semibold">Class Position:</TableCell>
                                    <TableCell colSpan={2} className="text-left font-mono font-semibold">
                                        {studentRank} / {totalRankedStudents}
                                    </TableCell>
                                </TableRow>
                            ) : null}
                        </TableFooter>
                    </Table>
                </div>
                
                <div className="mt-16 text-sm text-muted-foreground space-y-8">
                     <div className="flex justify-around gap-8">
                        <div className="flex-1 text-center">
                            <div className="border-b border-muted-foreground w-full"></div>
                            <p className="mt-2">Student Signature</p>
                        </div>
                        <div className="flex-1 text-center">
                            <div className="border-b border-muted-foreground w-full"></div>
                            <p className="mt-2">Administrator Signature</p>
                        </div>
                    </div>
                    <p className="text-xs text-center">This is a computer-generated document and is valid without a signature if verified by the administration.</p>
                </div>
            </main>
            
            <div className="mt-8 text-right print-hidden-in-child">
                <Button onClick={handlePrint} variant="outline" size="sm">
                    <Printer className="mr-2 h-4 w-4" />
                    Print This Statement
                </Button>
            </div>
        </Card>
    );
}

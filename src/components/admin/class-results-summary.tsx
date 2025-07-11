
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Printer } from 'lucide-react';
import { useRef, useState } from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';


import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { SavedResult } from '@/app/admin/dashboard/classes/[id]/results/actions';

interface ClassResultsSummaryProps {
    classData: ClassData;
    course: Course | null;
    savedResults: Record<string, SavedResult>;
}

const calculateModuleAverage = (finalMark?: number, practicalMark?: number): number | null => {
    const marks = [];
    if (finalMark !== undefined && finalMark !== null) marks.push(finalMark);
    if (practicalMark !== undefined && practicalMark !== null) marks.push(practicalMark);

    if (marks.length === 0) return null;
    
    const sum = marks.reduce((acc, mark) => acc + mark, 0);
    return sum / marks.length;
};

const getModuleResult = (studentId: string, moduleId: string, savedResults: Record<string, SavedResult>): number | null => {
    const studentResults = savedResults[studentId];
    if (!studentResults) return null;

    const moduleResult = studentResults.modules[moduleId];
    if (!moduleResult) return null;

    return calculateModuleAverage(moduleResult.finalMark, moduleResult.practicalMark);
};

const getStudentAverage = (studentId: string, courseModules: Course['modules'], savedResults: Record<string, SavedResult>): number | null => {
    if (!courseModules || courseModules.length === 0) return null;
    
    const moduleAverages = courseModules.map(module => 
        getModuleResult(studentId, module.id, savedResults)
    ).filter((avg): avg is number => avg !== null);

    if (moduleAverages.length === 0) return null;

    const sum = moduleAverages.reduce((acc, avg) => acc + avg, 0);
    return sum / moduleAverages.length;
};

const getOverallModuleAverage = (moduleId: string, enrolledStudents: ClassData['enrolledStudents'], savedResults: Record<string, SavedResult>): number | null => {
    const studentAverages = enrolledStudents.map(student => 
        getModuleResult(student.studentId, moduleId, savedResults)
    ).filter((avg): avg is number => avg !== null);

    if (studentAverages.length === 0) return null;

    const sum = studentAverages.reduce((acc, avg) => acc + avg, 0);
    return sum / studentAverages.length;
};


export default function ClassResultsSummary({ classData, course, savedResults }: ClassResultsSummaryProps) {
    const printRef = useRef<HTMLDivElement>(null);
    const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');

    if (!course) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Error</CardTitle>
                    <CardDescription>Course data for this class is missing.</CardDescription>
                </CardHeader>
            </Card>
        );
    }
    
    const handlePrint = () => {
        const printContent = printRef.current;
        if (!printContent) return;

        const printWindow = window.open('', '_blank', 'height=600,width=800');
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

        const pageStyle = `@page { size: ${orientation}; margin: 1cm; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .print\\:hidden { display: none !important; } .print\\:bg-white { background-color: white !important; } .print\\:bg-gray-100 { background-color: #f3f4f6 !important; } .print\\:border-none { border: none !important; } .print\\:shadow-none { box-shadow: none !important; } }`;

        printWindow.document.write(`<html><head><title>Print Report</title><style>${styles}${pageStyle}</style></head><body>`);
        printWindow.document.write(printContent.innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        
        setTimeout(() => { // Timeout needed for styles to apply in some browsers
            printWindow.print();
            printWindow.close();
        }, 250);
    }
    
    const courseModules = course.modules || [];

    return (
        <div className="w-full">
            <div className="flex justify-between items-center mb-4 print:hidden">
                 <div className="flex items-center gap-4">
                    <Label className="font-semibold">Orientation:</Label>
                    <RadioGroup 
                        value={orientation} 
                        onValueChange={(value) => setOrientation(value as 'landscape' | 'portrait')} 
                        className="flex items-center gap-4"
                    >
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="portrait" id="r-portrait" />
                            <Label htmlFor="r-portrait" className="cursor-pointer">Portrait</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="landscape" id="r-landscape" />
                            <Label htmlFor="r-landscape" className="cursor-pointer">Landscape</Label>
                        </div>
                    </RadioGroup>
                </div>
                <Button onClick={handlePrint} variant="outline">
                    <Printer className="mr-2 h-4 w-4" />
                    Print Report
                </Button>
            </div>
            <div ref={printRef}>
                <Card className="print:border-none print:shadow-none">
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle className="text-2xl font-bold font-headline">Results Summary</CardTitle>
                                <CardDescription>
                                    Showing final results for class #{classData.classIdNumber} - {classData.courseName}
                                    <br />
                                    Completed on {format(parseISO(classData.endDate), 'PPP')}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {classData.enrolledStudents.length === 0 ? (
                            <p className="text-muted-foreground text-center py-8">No students were enrolled in this class.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[200px] sticky left-0 bg-background z-10 print:bg-white">Student</TableHead>
                                            {courseModules.map(module => (
                                                <TableHead key={module.id} className="text-center">{module.name}</TableHead>
                                            ))}
                                            <TableHead className="text-center font-bold sticky right-0 bg-background z-10 print:bg-white">Student Average</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {classData.enrolledStudents.map(student => {
                                            const studentAverage = getStudentAverage(student.studentId, courseModules, savedResults);
                                            return (
                                                <TableRow key={student.studentId}>
                                                    <TableCell className="font-medium sticky left-0 bg-background z-10 print:bg-white">
                                                        {student.studentName}
                                                        <div className="text-xs text-muted-foreground">{student.studentNumber}</div>
                                                    </TableCell>
                                                    {courseModules.map(module => {
                                                        const result = getModuleResult(student.studentId, module.id, savedResults);
                                                        return (
                                                            <TableCell key={module.id} className="text-center font-mono">
                                                                {result !== null ? (
                                                                    <span className={cn(result < 60 && 'text-destructive')}>{result.toFixed(2)}%</span>
                                                                ) : '-'}
                                                            </TableCell>
                                                        );
                                                    })}
                                                    <TableCell className="text-center font-mono font-bold sticky right-0 bg-background z-10 print:bg-white">
                                                        {studentAverage !== null ? (
                                                            <span className={cn(studentAverage < 60 && 'text-destructive font-bold')}>{studentAverage.toFixed(2)}%</span>
                                                        ) : '-'}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                    <TableFooter>
                                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                                            <TableHead className="sticky left-0 bg-muted/50 z-10 print:bg-gray-100">Module Averages</TableHead>
                                            {courseModules.map(module => {
                                                const moduleAverage = getOverallModuleAverage(module.id, classData.enrolledStudents, savedResults);
                                                return (
                                                    <TableHead key={module.id} className="text-center font-mono font-bold">
                                                        {moduleAverage !== null ? `${moduleAverage.toFixed(2)}%` : '-'}
                                                    </TableHead>
                                                );
                                            })}
                                            <TableHead className="sticky right-0 bg-muted/50 z-10 print:bg-gray-100"></TableHead>
                                        </TableRow>
                                    </TableFooter>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

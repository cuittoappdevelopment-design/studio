
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Printer } from 'lucide-react';
import { useRef, useState } from 'react';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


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
    const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('landscape');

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

        const pageStyle = `@page { size: ${orientation}; margin: 1cm; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .print\\:hidden { display: none !important; } .print\\:block { display: block !important; } .print\\:grid { display: grid !important; } .print\\:grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; } .print\\:col-span-2 { grid-column: span 2 / span 2 !important; } .print\\:border-none { border: none !important; } .print\\:shadow-none { box-shadow: none !important; } .print\\:p-0 { padding: 0 !important; } .print\\:text-xs { font-size: 0.75rem !important; line-height: 1rem !important; } }`;

        printWindow.document.write(`<html><head><title>Print Report</title><style>${styles}${pageStyle}</style></head><body>`);
        printWindow.document.write(printContent.innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    }
    
    const courseModules = course.modules || [];

    return (
        <div className="w-full">
            <Card className="print:hidden mb-4">
                <CardHeader>
                    <CardTitle>Print Settings</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-8">
                     <RadioGroup 
                        value={orientation} 
                        onValueChange={(value) => setOrientation(value as 'portrait' | 'landscape')}
                        className="flex items-center gap-4"
                    >
                        <Label>Orientation:</Label>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="portrait" id="r-portrait" />
                            <Label htmlFor="r-portrait" className="cursor-pointer">Portrait</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="landscape" id="r-landscape" />
                            <Label htmlFor="r-landscape" className="cursor-pointer">Landscape</Label>
                        </div>
                    </RadioGroup>
                    <Button onClick={handlePrint} variant="outline" className="sm:ml-auto">
                        <Printer className="mr-2 h-4 w-4" />
                        Print Report
                    </Button>
                </CardContent>
            </Card>
            <div ref={printRef}>
                <div className="flex justify-end">
                    <div className="inline-grid grid-cols-1 md:grid-cols-3 md:gap-8 print:grid print:grid-cols-3 print:gap-8">
                        <div className="md:col-span-2 print:col-span-2">
                            <Card className="print:border-none print:shadow-none">
                                <CardHeader>
                                    <div>
                                        <CardTitle className="text-2xl font-bold font-headline">Results Summary</CardTitle>
                                        <CardDescription>
                                            Showing final results for class #{classData.classIdNumber} - {classData.courseName}
                                            <br />
                                            Completed on {format(parseISO(classData.endDate), 'PPP')}
                                        </CardDescription>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {classData.enrolledStudents.length === 0 ? (
                                        <p className="text-muted-foreground text-center py-8">No students were enrolled in this class.</p>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <TooltipProvider>
                                                <Table>
                                                    <TableHeader>
                                                        <TableRow>
                                                            <TableHead className="w-[200px] sticky left-0 bg-background z-10 print:bg-white">Student</TableHead>
                                                            {courseModules.map((module, index) => (
                                                                <TableHead key={module.id} className="text-center min-w-[50px] font-mono">
                                                                    <Tooltip>
                                                                        <TooltipTrigger asChild>
                                                                            <span>{index + 1}</span>
                                                                        </TooltipTrigger>
                                                                        <TooltipContent>
                                                                            <p>{module.name}</p>
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                </TableHead>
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
                                                                    {courseModules.map((module, index) => {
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
                                            </TooltipProvider>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>

                        <div className="mt-8 md:mt-0 md:w-48">
                            <Card className="print:border-none print:shadow-none">
                                <CardHeader className="print:p-0">
                                    <CardTitle className="text-base print:text-xs">Module Legend</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="print:text-xs">
                                                <TableHead className="w-[30px] h-auto p-1 print:p-0.5">#</TableHead>
                                                <TableHead className="h-auto p-1 print:p-0.5">Module Name</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {courseModules.map((module, index) => (
                                                <TableRow key={module.id} className="text-xs print:text-xs">
                                                    <TableCell className="font-mono p-1 print:p-0.5">{index + 1}</TableCell>
                                                    <TableCell className="p-1 print:p-0.5">{module.name}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

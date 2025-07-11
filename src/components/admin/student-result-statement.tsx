
'use client';

import { useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Printer, Download, Loader2 } from 'lucide-react';
import Image from 'next/image';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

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
        const moduleResult = studentResults.modules?.[module.id];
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
    const [isDownloading, setIsDownloading] = useState(false);
    const courseModules = course.modules || [];
    const studentOverallAverage = calculateStudentAverage(courseModules, studentResults);

    const handlePrint = () => {
        const printContentElement = cardRef.current;
        if (!printContentElement) return;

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

        const pageStyle = `@page { size: A4 portrait; margin: 1cm; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .print-hidden-in-child { display: none !important; } }`;

        printWindow.document.write('<html><head><title>Print Statement</title>');
        printWindow.document.write(`<style>${styles}${pageStyle}</style>`);
        
        const originalBgColor = printContentElement.style.backgroundColor;
        const buttonsToHide = printContentElement.querySelector('.print-hidden-in-child') as HTMLElement | null;
        
        // Hide buttons and set background to transparent for printing
        if (buttonsToHide) buttonsToHide.style.display = 'none';
        printContentElement.style.backgroundColor = 'transparent';
        
        printWindow.document.write('</head><body>');
        printWindow.document.write(printContentElement.innerHTML);
        printWindow.document.write('</body></html>');
        
        // Restore original styles
        if (buttonsToHide) buttonsToHide.style.display = '';
        printContentElement.style.backgroundColor = originalBgColor;
        
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    };

    const handleDownload = async () => {
        const elementToCapture = cardRef.current;
        if (!elementToCapture) return;

        setIsDownloading(true);

        const buttonsToHide = elementToCapture.querySelector('.print-hidden-in-child') as HTMLElement | null;
        if (buttonsToHide) {
            buttonsToHide.style.display = 'none';
        }
        
        const originalBgColor = elementToCapture.style.backgroundColor;
        elementToCapture.style.backgroundColor = 'transparent';

        const canvas = await html2canvas(elementToCapture, {
            scale: 2,
            backgroundColor: null,
        });
        
        if (buttonsToHide) {
            buttonsToHide.style.display = '';
        }
        elementToCapture.style.backgroundColor = originalBgColor;
        
        const imgData = canvas.toDataURL('image/png');
        
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();

        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const ratio = canvasWidth / canvasHeight;

        let imgWidth = pdfWidth;
        let imgHeight = imgWidth / ratio;
        
        if (imgHeight > pdfHeight) {
            imgHeight = pdfHeight;
            imgWidth = imgHeight * ratio;
        }
        
        const xOffset = (pdfWidth - imgWidth) / 2;
        const yOffset = (pdfHeight - imgHeight) / 2;

        pdf.addImage(imgData, 'PNG', xOffset, yOffset, imgWidth, imgHeight);
        pdf.save(`Statement-of-Results-${student.studentName.replace(/\s/g, '-')}.pdf`);
        
        setIsDownloading(false);
    };


    return (
        <Card ref={cardRef} className="p-4 sm:p-8 bg-background print:p-0 print:shadow-none print:border-none">
            <header className="flex justify-between items-start mb-6 print:mb-4">
                <div>
                    <h1 className="text-2xl font-bold font-headline print:text-xl">{companyDetails?.appName || 'Statement of Results'}</h1>
                    <p className="text-muted-foreground print:text-sm">{companyDetails?.name}</p>
                    <p className="text-xs text-muted-foreground">{companyDetails?.address}</p>
                </div>
                {companyDetails?.logoUrl && (
                    <Image src={companyDetails.logoUrl} alt="Company Logo" width={80} height={80} className="object-contain print:w-16 print:h-16" />
                )}
            </header>

            <main>
                <h2 className="text-center text-xl font-semibold mb-4 print:mb-3 print:text-lg">STATEMENT OF RESULTS</h2>
                
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 mb-6 print:mb-4 text-sm print:text-xs">
                    <div data-student-name={student.studentName}><span className="font-semibold">Student Name:</span> {student.studentName}</div>
                    <div><span className="font-semibold">Student Number:</span> {student.studentNumber}</div>
                    <div><span className="font-semibold">Identity Number:</span> {student.identityNumber}</div>
                    <div><span className="font-semibold">Date Issued:</span> {format(new Date(), 'PPP')}</div>
                </div>

                <div className="border rounded-lg p-3 print:p-2">
                    <h3 className="font-semibold print:text-sm">Course Details</h3>
                    <Separator className="my-1.5" />
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm print:text-xs">
                        <div><span className="font-semibold">Course:</span> {course.name}</div>
                        <div><span className="font-semibold">Instructor:</span> {classData.instructorName}</div>
                        <div><span className="font-semibold">Class Code:</span> {classData.classCode}</div>
                        <div><span className="font-semibold">Dates:</span> {format(parseISO(classData.startDate), 'dd MMM yyyy')} - {format(parseISO(classData.endDate), 'dd MMM yyyy')}</div>
                    </div>
                </div>

                <div className="mt-6 print:mt-4">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="p-2 print:text-xs">Module</TableHead>
                                <TableHead className="text-center font-bold p-2 print:text-xs">Your Average</TableHead>
                                <TableHead className="text-center p-2 print:text-xs">Class Average</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {courseModules.map(module => {
                                const moduleResult = studentResults.modules[module.id];
                                const studentModuleAverage = calculateModuleAverage(moduleResult?.finalMark, moduleResult?.practicalMark);
                                const classModuleAverage = classModuleAverages[module.id];
                                
                                return (
                                    <TableRow key={module.id}>
                                        <TableCell className="font-medium p-2 print:text-xs">{module.name}</TableCell>
                                        <TableCell className={cn("text-center font-mono font-bold p-2 print:text-xs", studentModuleAverage !== null && studentModuleAverage < 60 && "text-destructive")}>
                                            {studentModuleAverage !== null ? `${studentModuleAverage.toFixed(2)}%` : '-'}
                                        </TableCell>
                                        <TableCell className="text-center font-mono text-muted-foreground p-2 print:text-xs">
                                             {classModuleAverage !== null ? `${classModuleAverage.toFixed(2)}%` : '-'}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                        <TableFooter>
                            <TableRow className="bg-muted/50">
                                <TableCell colSpan={1} className="text-right font-bold text-base p-2 print:text-sm">Final Course Result:</TableCell>
                                <TableCell colSpan={2} className={cn(
                                    "text-left font-mono font-bold text-base p-2 print:text-sm",
                                    studentOverallAverage !== null && studentOverallAverage < 60 && "text-destructive"
                                )}>
                                    {studentOverallAverage !== null ? `${studentOverallAverage.toFixed(2)}%` : 'Incomplete'}
                                </TableCell>
                            </TableRow>
                             {studentRank && totalRankedStudents && totalRankedStudents > 0 ? (
                                <TableRow className="bg-muted/50">
                                    <TableCell colSpan={1} className="text-right font-semibold p-2 print:text-sm">Class Position:</TableCell>
                                    <TableCell colSpan={2} className="text-left font-mono font-semibold p-2 print:text-sm">
                                        {studentRank} / {totalRankedStudents}
                                    </TableCell>
                                </TableRow>
                            ) : null}
                        </TableFooter>
                    </Table>
                </div>
                
                <div className="mt-8 print:mt-4 text-sm text-muted-foreground space-y-4 print:space-y-2">
                     <div className="flex justify-around gap-8 pt-4">
                        <div className="flex-1 text-center">
                            <div className="border-b border-muted-foreground w-full"></div>
                            <p className="mt-1 print:text-xs">Student Signature</p>
                        </div>
                        <div className="flex-1 text-center">
                            <div className="border-b border-muted-foreground w-full"></div>
                            <p className="mt-1 print:text-xs">Administrator Signature</p>
                        </div>
                    </div>
                    <p className="text-xs text-center">This is a computer-generated document and is valid without a signature if verified by the administration.</p>
                </div>
            </main>
            
            <div className="mt-8 text-right print-hidden-in-child flex items-center justify-end gap-2">
                <Button onClick={handleDownload} variant="outline" size="sm" disabled={isDownloading}>
                    {isDownloading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Downloading...
                        </>
                    ) : (
                        <>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                        </>
                    )}
                </Button>
                <Button onClick={handlePrint} variant="outline" size="sm">
                    <Printer className="mr-2 h-4 w-4" />
                    Print This Statement
                </Button>
            </div>
        </Card>
    );
}

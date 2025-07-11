
'use client';

import { useState } from 'react';
import StudentResultStatement from '@/components/admin/student-result-statement';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Printer, UserCheck, Download, Loader2, FileArchive, ChevronDown, Eye } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuPortal
} from "@/components/ui/dropdown-menu"
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';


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
    const [isDownloadingAll, setIsDownloadingAll] = useState(false);
    const [isZipping, setIsZipping] = useState(false);
    const [isSelectStudentDialogOpen, setIsSelectStudentDialogOpen] = useState(false);
    const [displayCount, setDisplayCount] = useState<'all' | number>('all');

    const handleSelectAll = (isChecked: boolean) => {
        if (isChecked) {
            const allStudentIds = new Set(classData.enrolledStudents.map(s => s.studentId));
            setSelectedStudents(allStudentIds);
        } else {
            setSelectedStudents(new Set());
        }
    };
    
    const handlePrint = (mode: 'all' | 'selected') => {
        let contentToPrint = '';
        const styles = Array.from(document.styleSheets)
            .map(styleSheet => {
                try {
                    return Array.from(styleSheet.cssRules).map(rule => rule.cssText).join('');
                } catch (e) {
                    return '';
                }
            }).join('\n');
        
        const pageStyle = `@page { size: A4 portrait; margin: 1cm; } @media print { .print-hidden-in-child { display: none !important; } .statement-container { page-break-after: always; } }`;

        const statementsToPrint = document.querySelectorAll('.statement-container');
        
        statementsToPrint.forEach(statement => {
            const studentId = statement.getAttribute('data-student-id');
            const isSelected = selectedStudents.has(studentId || '');
            const shouldPrint = mode === 'all' || (mode === 'selected' && isSelected);
            
            if (shouldPrint) {
                const cardElement = statement.firstElementChild as HTMLElement;
                if(cardElement) {
                    const buttonsToHide = cardElement.querySelector('.print-hidden-in-child') as HTMLElement | null;
                    if (buttonsToHide) buttonsToHide.style.display = 'none';
                    contentToPrint += `<div class="statement-container">${cardElement.innerHTML}</div>`;
                    if (buttonsToHide) buttonsToHide.style.display = '';
                }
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

        printWindow.document.write(`<html><head><title>Print Statements</title><style>${styles}${pageStyle}</style></head><body>${contentToPrint}</body></html>`);
        printWindow.document.close();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    };

    const processPdfDownload = async (elements: NodeListOf<Element>, zip?: JSZip) => {
        const pdf = zip ? null : new jsPDF('p', 'mm', 'a4');
        const pdfWidth = new jsPDF('p', 'mm', 'a4').internal.pageSize.getWidth();
        const pdfHeight = new jsPDF('p', 'mm', 'a4').internal.pageSize.getHeight();
        let pageAdded = false;

        for (const elementToCapture of Array.from(elements)) {
            const cardElement = elementToCapture as HTMLElement;
            const buttonsToHide = cardElement.querySelector('.print-hidden-in-child') as HTMLElement | null;
            if (buttonsToHide) buttonsToHide.style.display = 'none';

            const canvas = await html2canvas(cardElement, { scale: 2, backgroundColor: null });
            
            if (buttonsToHide) buttonsToHide.style.display = '';

            const imgData = canvas.toDataURL('image/png');
            const ratio = canvas.width / canvas.height;
            let imgWidth = pdfWidth;
            let imgHeight = imgWidth / ratio;
            
            if (imgHeight > pdfHeight) {
                imgHeight = pdfHeight;
                imgWidth = imgHeight * ratio;
            }
            
            const xOffset = (pdfWidth - imgWidth) / 2;
            const yOffset = (pdfHeight - imgHeight) / 2;

            if (zip) {
                const singlePdf = new jsPDF('p', 'mm', 'a4');
                const studentName = (elementToCapture.querySelector('[data-student-name]') as HTMLElement)?.dataset.studentName || 'student';
                singlePdf.addImage(imgData, 'PNG', xOffset, yOffset, imgWidth, imgHeight);
                const pdfBlob = singlePdf.output('blob');
                zip.file(`Statement-${studentName.replace(/\s/g, '-')}.pdf`, pdfBlob);
            } else if (pdf) {
                if (pageAdded) pdf.addPage();
                pdf.addImage(imgData, 'PNG', xOffset, yOffset, imgWidth, imgHeight);
                pageAdded = true;
            }
        }
        return pdf;
    }

    const handleDownloadAll = async () => {
        setIsDownloadingAll(true);
        const statementsToDownload = document.querySelectorAll('.statement-container');
        const pdf = await processPdfDownload(statementsToDownload);
        if (pdf) {
            pdf.save(`All-Statements-${classData.courseName}.pdf`);
        }
        setIsDownloadingAll(false);
    };

    const handleDownloadZip = async () => {
        setIsZipping(true);
        const zip = new JSZip();
        const statementsToDownload = document.querySelectorAll('.statement-container');
        await processPdfDownload(statementsToDownload, zip);
        const content = await zip.generateAsync({ type: "blob" });
        saveAs(content, `All-Statements-${classData.courseName}.zip`);
        setIsZipping(false);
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

    const studentsToDisplay = displayCount === 'all'
        ? classData.enrolledStudents
        : classData.enrolledStudents.slice(0, displayCount);
    
    return (
        <div className="space-y-8">
            <div className="space-y-4">
                <Card>
                    <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-end gap-4">
                        <Dialog open={isSelectStudentDialogOpen} onOpenChange={setIsSelectStudentDialogOpen}>
                            <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                    <DialogTitle>Select Students</DialogTitle>
                                    <DialogDescription>
                                        Choose which student statements you would like to print.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-3 max-h-96 overflow-y-auto p-1">
                                    {classData.enrolledStudents.map(student => (
                                        <div key={student.studentId} className="flex items-center space-x-3 p-2 rounded-md hover:bg-muted">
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

                         <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button>
                                    Actions
                                    <ChevronDown className="ml-2 h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuSub>
                                    <DropdownMenuSubTrigger>
                                        <Eye className="mr-2 h-4 w-4" />
                                        <span>View Options</span>
                                    </DropdownMenuSubTrigger>
                                    <DropdownMenuPortal>
                                        <DropdownMenuSubContent>
                                            <DropdownMenuItem onSelect={() => setDisplayCount(1)}>Show 1 Statement</DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => setDisplayCount(2)}>Show 2 Statements</DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => setDisplayCount('all')}>Show All Statements</DropdownMenuItem>
                                        </DropdownMenuSubContent>
                                    </DropdownMenuPortal>
                                </DropdownMenuSub>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={() => setIsSelectStudentDialogOpen(true)}>
                                    <UserCheck className="mr-2 h-4 w-4" />
                                    <span>Select Students to Print ({selectedStudents.size})</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => handlePrint('all')}>
                                    <Printer className="mr-2 h-4 w-4" />
                                    <span>Print All Statements</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={handleDownloadAll} disabled={isDownloadingAll || isZipping}>
                                     {isDownloadingAll ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <Download className="mr-2 h-4 w-4" />
                                    )}
                                    <span>Download All (Single PDF)</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={handleDownloadZip} disabled={isZipping || isDownloadingAll}>
                                    {isZipping ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <FileArchive className="mr-2 h-4 w-4" />
                                    )}
                                    <span>Download All (ZIP)</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </CardContent>
                </Card>
            </div>
            {studentsToDisplay.map(student => {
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

    
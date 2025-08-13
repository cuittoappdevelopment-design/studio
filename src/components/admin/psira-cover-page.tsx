
'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Download, Loader2, Printer } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import type { CompanyDetails, UserData } from '@/app/admin/dashboard/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';

interface PsiraCoverPageProps {
    classData: ClassData;
    companyDetails: CompanyDetails | null;
    numberPassed: number;
    numberFailed: number;
    instructor: UserData | undefined;
    manager: UserData | undefined;
}

export default function PsiraCoverPageComponent({ classData, companyDetails, numberPassed, numberFailed, instructor, manager }: PsiraCoverPageProps) {
    const pageRef = useRef<HTMLDivElement>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const handlePrint = () => {
        const printContentElement = pageRef.current;
        if (!printContentElement) return;

        const printWindow = window.open('', '_blank', 'height=1123,width=794');
        if (!printWindow) {
            alert('Please allow pop-ups for this website');
            return;
        }
        
        const styles = Array.from(document.styleSheets).map(styleSheet => {
            try { return Array.from(styleSheet.cssRules).map(rule => rule.cssText).join(''); } 
            catch (e) { return ''; }
        }).join('\n');
        
        const pageStyle = `@page { size: A4 portrait; margin: 0; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .print-hidden { display: none !important; } .print-container { transform: scale(1) !important; width: 100% !important; height: 100% !important; display: block !important; } }`;
        
        printWindow.document.write(`<html><head><title>Print PSIRA Cover Page</title><style>${styles}${pageStyle}</style></head><body>`);
        printWindow.document.write(`<div class="print-container">${printContentElement.innerHTML}</div>`);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    };

    const handleDownload = async () => {
        const elementToCapture = pageRef.current;
        if (!elementToCapture) return;
        setIsProcessing(true);

        try {
            const canvas = await html2canvas(elementToCapture, { scale: 3, backgroundColor: 'white' });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`PSIRA-Cover-${classData.classCode}.pdf`);
        } catch (error) {
            console.error("Failed to download PDF", error);
        } finally {
            setIsProcessing(false);
        }
    };
    
    const studentRows = [...classData.enrolledStudents];
    while(studentRows.length < 15) {
        studentRows.push({ studentId: `blank-${studentRows.length}`, studentName: '', surname: '', identityNumber: '', psiraNumber: '' } as any);
    }
    const formattedStartDate = format(parseISO(classData.startDate), 'ddMMyy');
    const refNo = `${formattedStartDate} - ${classData.courseCode}`;

    return (
        <div className="space-y-4">
            <div className="flex justify-end gap-2 print-hidden">
                 <Button onClick={handleDownload} variant="outline" size="sm" disabled={isProcessing}>
                    {isProcessing ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing...</>
                    ) : (
                        <><Download className="mr-2 h-4 w-4" />Download</>
                    )}
                </Button>
                <Button onClick={handlePrint} variant="outline" size="sm">
                    <Printer className="mr-2 h-4 w-4" />Print
                </Button>
            </div>
            <div ref={pageRef} className="w-[210mm] h-[297mm] bg-white p-8 shadow-lg text-black font-sans text-xs">
                <div className="flex justify-between items-start">
                    <div className="w-1/3">
                        <Image src="/logo.png" alt="Company Logo" width={80} height={80} data-ai-hint="logo africa"/>
                    </div>
                    <div className="w-2/3 text-right">
                        <h1 className="font-bold text-lg">{companyDetails?.name || 'CUITTO TRAINING ACADEMY'}</h1>
                        <p>{companyDetails?.address?.split(',')[0] || '60 Mitchell, Street'}</p>
                        <p>P.O.Box 689</p>
                        <p>{companyDetails?.address?.split(',').slice(1).join(',').trim() || 'Uitenhage\n6230'}</p>
                        <p>Psira No. {companyDetails?.psiraRegistrationNumber || '329718'}/{companyDetails?.psiraTrainingNumber || 'T366'}</p>
                    </div>
                </div>

                <div className="flex justify-between items-start mt-8">
                     <div className="w-1/2">
                        <p>The Director</p>
                        <p>PSIRA</p>
                        <p>Private bage X817</p>
                        <p>PRETORIA</p>
                        <p>0001</p>
                    </div>
                    <div className="w-1/2 text-right">
                        <p>ref. No CPS. &nbsp;&nbsp;&nbsp;&nbsp; {refNo}</p>
                    </div>
                </div>

                <div className="mt-8">
                    <p className="font-bold">COURSE REPORTS : Grade {classData.courseCode}</p>
                    <p className="mt-2">Herewith Course reports and copies of identity documents for your information in respect of the under-mentioned Course</p>
                </div>
                
                <div className="mt-4 border-y-2 border-black py-2">
                    <p className="font-bold text-center">PARTICULARS OF COURSE</p>
                </div>
                
                <table className="w-full mt-2">
                    <tbody>
                        <tr>
                            <td className="w-1/4 py-1">DATE : {format(parseISO(classData.startDate), 'dd Jul yyyy')}</td>
                            <td className="w-1/4 py-1">Till {format(parseISO(classData.endDate), 'dd Jul yyyy')}</td>
                            <td className="w-1/4 py-1">Number of Students</td>
                            <td className="w-1/4 py-1">{classData.enrolledStudents.length}</td>
                        </tr>
                         <tr>
                            <td className="py-1"></td>
                            <td className="py-1"></td>
                            <td className="py-1">Number Failed</td>
                            <td className="py-1">{numberFailed}</td>
                        </tr>
                        <tr>
                            <td className="py-1"></td>
                            <td className="py-1"></td>
                            <td className="py-1">Number Passed</td>
                            <td className="py-1">{numberPassed}</td>
                        </tr>
                        <tr>
                            <td className="py-1"></td>
                            <td className="py-1"></td>
                            <td className="py-1">Course Reports Enclosed</td>
                            <td className="py-1">{classData.enrolledStudents.length}</td>
                        </tr>
                    </tbody>
                </table>
                
                <div className="mt-4 border-y-2 border-black py-2 flex justify-between">
                    <p className="font-bold">PARTICULARS OF TRAINING</p>
                    <p className="font-bold">Instructor</p>
                </div>

                <table className="w-full mt-2">
                    <tbody>
                        <tr>
                            <td className="w-1/4 py-1">Name</td>
                            <td className="w-3/4 py-1">{instructor?.name}</td>
                        </tr>
                        <tr>
                            <td className="py-1">PSIRA No.</td>
                            <td className="py-1">{instructor?.psiraNumber}</td>
                        </tr>
                        <tr>
                            <td className="py-1">ID NO.</td>
                            <td className="py-1">{instructor?.identityNumber}</td>
                        </tr>
                    </tbody>
                </table>

                 <div className="mt-4 border-y-2 border-black py-2">
                    <p className="font-bold text-center">CLASSROOM(s) PARTICULARS</p>
                </div>
                <p className="text-center mt-2">CLASSROOMS {classData.classroomNumber} : CAPACITY {classData.classCapacity}</p>
                
                <table className="w-full mt-4 text-[10px]">
                    <thead>
                        <tr className="border-b-2 border-black">
                            <th className="w-1/4 pb-1 text-left">Surname</th>
                            <th className="w-1/4 pb-1 text-left">Name</th>
                            <th className="w-1/4 pb-1 text-left">Identity Number</th>
                            <th className="w-1/4 pb-1 text-left">Psira</th>
                        </tr>
                    </thead>
                    <tbody>
                        {studentRows.slice(0, 15).map((student, index) => (
                            <tr key={student.studentId}>
                                <td className="pt-0.5">{(student.studentName?.split(' ').pop() || '')}</td>
                                <td className="pt-0.5">{(student.studentName?.split(' ').slice(0,-1).join(' ') || '')}</td>
                                <td className="pt-0.5">{student.identityNumber}</td>
                                <td className="pt-0.5">{student.psiraNumber || 'Pending'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="mt-20 flex justify-between items-end">
                    <div className="text-center w-[200px]">
                        <div className="h-10"></div>
                        <p className="border-t border-dotted border-black pt-1">Instructor</p>
                        <p>{instructor?.name}</p>
                        <p>{instructor?.identityNumber}</p>
                        <p>{instructor?.psiraNumber}</p>
                    </div>
                    <div className="text-center w-[200px]">
                        <p>01 Aug 2025</p>
                        <p className="border-t border-dotted border-black pt-1">DATE</p>
                    </div>
                     <div className="text-center w-[200px]">
                         <div className="h-10"></div>
                        <p className="border-t border-dotted border-black pt-1">Manager</p>
                        <p>{manager?.name}</p>
                        <p>{manager?.identityNumber}</p>
                        <p>{manager?.employeeNumber}</p>
                    </div>
                </div>

            </div>
        </div>
    );
}

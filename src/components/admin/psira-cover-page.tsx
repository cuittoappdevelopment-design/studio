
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
            const canvas = await html2canvas(elementToCapture, { scale: 3, backgroundColor: null });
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

    const mailNumber = ``; // This needs a source
    const refNo = `${format(parseISO(classData.startDate), 'yyyyMMdd')}-${classData.classCode.replace(/-/g, '_')}`;

    const studentRows = [...classData.enrolledStudents];
    // Add blank rows to ensure there are always 15 rows in the table
    while(studentRows.length < 15) {
        studentRows.push({ studentId: `blank-${studentRows.length}`, studentName: '', surname: '', identityNumber: '', psiraNumber: '' } as any);
    }
    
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
            <div ref={pageRef} className="w-[794px] h-[1123px] bg-white p-8 shadow-lg text-black relative font-sans text-xs">
                {/* Background Image */}
                <Image
                    src="/psira-cover-page-template.png"
                    alt="PSIRA Cover Page Template"
                    layout="fill"
                    objectFit="cover"
                    className="absolute inset-0 z-0"
                />

                {/* Content Overlay */}
                <div className="relative z-10">
                    {/* Header Section */}
                    <div className="absolute top-[38px] right-[90px] font-semibold text-lg">{mailNumber}</div>
                    <div className="absolute top-[68px] right-[90px] text-xs">
                        {companyDetails?.name || 'CUITTO TRAINING ACADEMY'} <br />
                        {companyDetails?.address || '60 Mitchell Street, Uitenhage, 6230'} <br/>
                        P.O. BOX 17159, Saltville, 6058<br/>
                        Psira No. {companyDetails?.psiraRegistrationNumber || 'N/A'}
                    </div>

                    <div className="absolute top-[170px] left-[70px] text-xs">
                        <p>The Director</p>
                        <p>PSIRA</p>
                        <p>Private bage X817</p>
                        <p>PRETORIA</p>
                        <p>0001</p>
                    </div>

                    <div className="absolute top-[178px] right-[90px] text-xs">{refNo}</div>
                    <div className="absolute top-[230px] right-[400px] text-xs">{classData.courseCode}</div>
                    <div className="absolute top-[230px] right-[90px] text-xs italic">Distance Learning</div>

                    {/* Particulars of Course */}
                    <div className="absolute top-[305px] left-[200px]">{format(parseISO(classData.startDate), 'dd MMM yyyy')}</div>
                    <div className="absolute top-[305px] left-[460px]">{format(parseISO(classData.endDate), 'dd MMM yyyy')}</div>

                    <div className="absolute top-[338px] left-[270px]">{classData.enrolledStudents.length}</div>
                    <div className="absolute top-[357px] left-[270px]">{numberFailed}</div>
                    <div className="absolute top-[375px] left-[270px]">{numberPassed}</div>
                    <div className="absolute top-[393px] left-[270px]">{numberPassed}</div>

                    {/* Particulars of Training */}
                    <div className="absolute top-[447px] left-[270px]">{instructor?.name}</div>
                    <div className="absolute top-[465px] left-[270px]">{instructor?.psiraNumber}</div>
                    <div className="absolute top-[483px] left-[270px]">{instructor?.identityNumber}</div>
                    
                    {/* PSIRA Stamp Area */}
                    <div className="absolute top-[335px] right-[100px] h-[100px] w-[200px] border border-dashed flex items-center justify-center text-muted-foreground">
                        PSIRA Stamp Here
                    </div>

                    {/* Classroom Particulars */}
                    <div className="absolute top-[550px] left-[150px]">CLASSROOM 1</div>
                    <div className="absolute top-[550px] left-[270px]">{classData.classCapacity}</div>

                    {/* Student List */}
                    <div className="absolute top-[592px] left-[70px] w-[650px]">
                        <table className="w-full text-left text-[10px]">
                            <thead>
                                <tr className="border-b-2 border-black">
                                    <th className="w-[25%] pb-1">Surname</th>
                                    <th className="w-[25%] pb-1">Name</th>
                                    <th className="w-[25%] pb-1">Identity Number</th>
                                    <th className="w-[25%] pb-1">Psira Number</th>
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
                    </div>

                    {/* Footer Signatures */}
                    <div className="absolute bottom-[100px] left-[70px] text-center w-[200px]">
                        <p className="border-t border-dotted border-black mt-8 pt-1">{instructor?.name}</p>
                        <p>{instructor?.identityNumber}</p>
                        <p>{instructor?.psiraNumber}</p>
                    </div>

                    <div className="absolute bottom-[100px] right-[90px] text-center w-[200px]">
                         <p className="border-t border-dotted border-black mt-8 pt-1">{manager?.name}</p>
                        <p>{manager?.identityNumber}</p>
                        <p>{manager?.employeeNumber}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

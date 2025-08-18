
'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Download, Loader2, Printer, ArrowLeft } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import type { CompanyDetails } from '@/app/admin/dashboard/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import Link from 'next/link';

interface StudentRollSheetProps {
    classData: ClassData;
    companyDetails: CompanyDetails | null;
    instructor: { name: string } | undefined;
    trainingManager: { name: string } | undefined;
}

export default function StudentRollSheet({ classData, companyDetails, instructor, trainingManager }: StudentRollSheetProps) {
    const pageRef = useRef<HTMLDivElement>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const handlePrint = () => {
        const printContentElement = pageRef.current;
        if (!printContentElement) return;

        const printWindow = window.open('', '_blank', 'height=800,width=1200');
        if (!printWindow) {
            alert('Please allow pop-ups for this website');
            return;
        }
        
        const styles = Array.from(document.styleSheets).map(styleSheet => {
            try { return Array.from(styleSheet.cssRules).map(rule => rule.cssText).join(''); } 
            catch (e) { return ''; }
        }).join('\n');
        
        const pageStyle = `@page { size: A4 landscape; margin: 0; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .print-hidden { display: none !important; } .print-container { transform: scale(1) !important; width: 100% !important; height: 100% !important; display: block !important; } }`;
        
        printWindow.document.write(`<html><head><title>Print Roll Sheet</title><style>${styles}${pageStyle}</style></head><body>`);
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
            const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`Roll-Sheet-${classData.classCode}.pdf`);
        } catch (error) {
            console.error("Failed to download PDF", error);
        } finally {
            setIsProcessing(false);
        }
    };
    
    const students = classData.enrolledStudents || [];
    const emptyRowsCount = Math.max(0, 20 - students.length);
    const emptyRows = Array.from({ length: emptyRowsCount }, (_, i) => i);
    
    const courseReference = `${format(parseISO(classData.startDate), 'yyyyMMdd')} - ${classData.courseCode}`;

    return (
        <div className="space-y-4">
             <div className="flex justify-between items-center print-hidden">
                <Button asChild variant="outline">
                    <Link href={`/admin/dashboard/classes/${classData.id}`}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Class
                    </Link>
                </Button>
                <div className="flex justify-end gap-2">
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
            </div>
            <div ref={pageRef} className="w-[297mm] h-[210mm] bg-white px-6 py-2 shadow-lg text-black font-sans text-xs">
                 <div className="flex justify-between items-start mb-4">
                    <div className="w-1/4">
                        {companyDetails?.logoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={companyDetails.logoUrl} alt="Company Logo" className="h-24 w-24 object-contain" />
                        ) : (
                            <Image src="https://placehold.co/100x100.png" alt="Company Logo" width={90} height={90} data-ai-hint="logo africa" />
                        )}
                        <p className="text-xs italic mt-1">Training The Nation</p>
                    </div>
                    <div className="w-1/2 text-center">
                        <h1 className="font-bold text-2xl mt-2" style={{fontFamily: '"Comic Sans MS", cursive, sans-serif'}}>{companyDetails?.name || 'CUITTO TRAINING ACADEMY'}</h1>
                        <p className="text-sm">PSIRA REG: {companyDetails?.psiraRegistrationNumber || '329718'}/{companyDetails?.psiraTrainingNumber || 'T366'}</p>
                        <div className="mt-4 text-center">
                            <p><span className="font-bold">Grade:</span> {classData.courseCode}</p>
                            <p><span className="font-bold">Course Reference:</span> {courseReference}</p>
                        </div>
                    </div>
                    <div className="w-1/4"></div>
                </div>
                
                {/* Title and Dates */}
                <div className="mt-2">
                    <h2 className="text-xl font-bold text-left">ROLL SHEET</h2>
                    <div className="text-center -mt-6">
                        <span><span className="font-bold">from</span> {format(parseISO(classData.startDate), 'dd-MMM-yyyy')}</span>
                        <span className="ml-8"><span className="font-bold">Till</span> {format(parseISO(classData.endDate), 'dd-MMM-yyyy')}</span>
                    </div>
                </div>


                {/* Student Table */}
                <table className="w-full mt-4 border-collapse border border-gray-300 text-[10px]">
                    <thead>
                        <tr className="bg-gray-200">
                            <th className="border border-gray-300 px-1 py-0.5 w-[4%]">No.</th>
                            <th className="border border-gray-300 px-1 py-0.5 w-[18%] text-left">Surname</th>
                            <th className="border border-gray-300 px-1 py-0.5 w-[18%] text-left">Names</th>
                            <th className="border border-gray-300 px-1 py-0.5 w-[12%] text-left">Identity Number</th>
                            <th className="border border-gray-300 px-1 py-0.5 w-[9.6%] text-left">Monday</th>
                            <th className="border border-gray-300 px-1 py-0.5 w-[9.6%] text-left">Tuesday</th>
                            <th className="border border-gray-300 px-1 py-0.5 w-[9.6%] text-left">Wednesday</th>
                            <th className="border border-gray-300 px-1 py-0.5 w-[9.6%] text-left">Thursday</th>
                            <th className="border border-gray-300 px-1 py-0.5 w-[9.6%] text-left">Friday</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.map((student, index) => (
                             <tr key={student.studentId}>
                                <td className="border border-gray-300 px-1 py-0.5 text-center align-top">{index + 1}</td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top">{student.studentName.split(' ').pop()}</td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top">{student.studentName.split(' ').slice(0, -1).join(' ')}</td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top">{student.identityNumber}</td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                            </tr>
                        ))}
                         {emptyRows.map((_, index) => (
                             <tr key={`empty-${index}`}>
                                <td className="border border-gray-300 px-1 py-0.5 text-center h-4 align-top">{students.length + index + 1}</td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                                <td className="border border-gray-300 px-1 py-0.5 align-top"></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                
                {/* Footer */}
                <table className="w-full mt-8">
                    <tbody>
                        <tr>
                            <td className="w-1/3 text-center">
                                <p className="h-6"></p>
                                <p className="border-t border-dotted border-black mx-auto w-2/3">{instructor?.name || ''}</p>
                                <p className="pt-1 font-bold">Instructor</p>
                            </td>
                            <td className="w-1/3 text-center">
                                 <p className="h-6"></p>
                                <p className="border-t border-dotted border-black mx-auto w-2/3"></p>
                                <p className="pt-1 font-bold">Date</p>
                            </td>
                            <td className="w-1/3 text-center">
                                <p className="h-6"></p>
                                <p className="border-t border-dotted border-black mx-auto w-2/3">{trainingManager?.name || ''}</p>
                                <p className="pt-1 font-bold">Training Manager</p>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );
}


'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { format, parseISO } from 'date-fns';
import { Download, Printer, Loader2 } from 'lucide-react';
import Image from 'next/image';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import type { ClassData, EnrolledStudent } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { CompanyDetails } from '@/app/admin/dashboard/company/actions';
import { UserData } from '@/app/admin/dashboard/actions';

interface CertificateDisplayProps {
    student: UserData;
    classData: ClassData;
    course: Course;
    companyDetails: CompanyDetails | null;
    studentOverallAverage: number | null;
}

export default function CertificateDisplay({ 
    student, 
    classData, 
    course, 
    companyDetails, 
    studentOverallAverage
}: CertificateDisplayProps) {
    const certificateRef = useRef<HTMLDivElement>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    
    // Create a unique certificate number
    const certificateNumber = `CERT-${classData.classIdNumber}-${student.studentNumber}-${parseISO(classData.endDate).getFullYear()}`;

    const handlePrint = () => {
        const printContentElement = certificateRef.current;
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
        
        const pageStyle = `@page { size: A4 landscape; margin: 0; } @media print { .print-hidden-in-child { display: none !important; } .certificate-container { transform: scale(0.95); margin-top: -2rem; } }`;
        
        printWindow.document.write(`<html><head><title>Print Certificate</title><style>${styles}${pageStyle}</style></head><body>`);
        printWindow.document.write(`<div class="certificate-container">${printContentElement.innerHTML}</div>`);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    };

    const handleDownload = async () => {
        const elementToCapture = certificateRef.current;
        if (!elementToCapture) return;

        setIsProcessing(true);
        
        const canvas = await html2canvas(elementToCapture, {
            scale: 3, // Higher scale for better quality
            backgroundColor: null,
            logging: false,
            useCORS: true,
        });
        
        const imgData = canvas.toDataURL('image/png');
        
        const pdf = new jsPDF('l', 'mm', 'a4'); // Landscape A4
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`Certificate-${student.name.replace(/\s/g, '-')}-${course.name}.pdf`);
        
        setIsProcessing(false);
    };
    
    return (
        <div className="space-y-4">
            <div 
                ref={certificateRef} 
                className="relative w-full aspect-[297/210] border-4 border-primary bg-background p-6 flex flex-col items-center justify-center text-center shadow-lg print:border-none print:shadow-none"
                style={{ fontFamily: 'serif' }}
            >
                {/* Decorative border */}
                <div className="absolute inset-2 border-2 border-secondary"></div>
                <div className="absolute inset-3 border-2 border-primary/50"></div>
                
                <div className="relative z-10 w-full flex flex-col items-center justify-center h-full">
                    {companyDetails?.logoUrl && (
                        <Image src={companyDetails.logoUrl} alt="Company Logo" width={80} height={80} className="object-contain mb-4" />
                    )}

                    <h1 className="text-3xl font-bold tracking-wider text-primary">{companyDetails?.appName || 'Training Academy'}</h1>
                    <p className="text-sm mt-1">{companyDetails?.name}</p>

                    <p className="text-xl mt-8">This certifies that</p>
                    <h2 className="text-4xl font-bold my-4 border-b-2 border-primary px-8 pb-2">{student.name}</h2>

                    <p className="text-xl">has successfully completed the course</p>
                    <h3 className="text-3xl font-semibold my-4">{course.name}</h3>

                    <p className="text-lg">on this day, {format(parseISO(classData.endDate), 'do MMMM yyyy')}.</p>

                    <div className="mt-auto w-full flex justify-between items-end pt-8">
                        <div className="text-left text-xs text-muted-foreground">
                            <p className="border-t-2 border-gray-400 pt-1">Administrator Signature</p>
                        </div>
                        <div className="text-center text-xs text-muted-foreground">
                            <p>Certificate No: {certificateNumber}</p>
                        </div>
                        <div className="text-right text-xs text-muted-foreground">
                            <p className="border-t-2 border-gray-400 pt-1">Instructor Signature</p>
                        </div>
                    </div>
                </div>
            </div>
             <div className="mt-4 flex items-center justify-end gap-2 print:hidden">
                <Button onClick={handleDownload} variant="outline" size="sm" disabled={isProcessing}>
                    {isProcessing ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing...</>
                    ) : (
                        <><Download className="mr-2 h-4 w-4" />Download</>
                    )}
                </Button>
                <Button onClick={handlePrint} variant="outline" size="sm" disabled={isProcessing}>
                    <Printer className="mr-2 h-4 w-4" />Print
                </Button>
            </div>
        </div>
    );
}

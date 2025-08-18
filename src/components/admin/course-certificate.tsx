
'use client';

import { useRef, useState, useLayoutEffect, useEffect } from 'react';
import Image from 'next/image';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import type { CompanyDetails } from '@/app/admin/dashboard/company/actions';
import type { ClassData, EnrolledStudent } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import { Button } from '@/components/ui/button';
import { Download, Loader2, Printer } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { getUsers, type UserData } from '@/app/admin/dashboard/actions';

interface CourseCertificateProps {
    student: EnrolledStudent;
    classData: ClassData;
    course: Course;
    companyDetails: CompanyDetails | null;
}

const getGradeStyles = (courseName: string): {
    borderColorClass: string;
    isLandscape: boolean;
} => {
    const upperCaseName = courseName.toUpperCase();
    if (upperCaseName.includes("GRADE E")) return { borderColorClass: "border-green-700", isLandscape: false };
    if (upperCaseName.includes("GRADE D")) return { borderColorClass: "border-blue-700", isLandscape: false };
    if (upperCaseName.includes("GRADE C")) return { borderColorClass: "border-red-700", isLandscape: false };
    if (upperCaseName.includes("GRADE B")) return { borderColorClass: "border-purple-700", isLandscape: false };
    if (upperCaseName.includes("GRADE A")) return { borderColorClass: "border-yellow-500", isLandscape: false };
    if (upperCaseName.includes("AR")) return { borderColorClass: "border-gray-700", isLandscape: true };
    return { borderColorClass: "border-gray-800", isLandscape: false };
};


export default function CourseCertificate({ student, classData, course, companyDetails }: CourseCertificateProps) {
    const certificateWrapperRef = useRef<HTMLDivElement>(null);
    const certificateContentRef = useRef<HTMLDivElement>(null);
    const [instructor, setInstructor] = useState<UserData | null>(null);
    const [trainingManager, setTrainingManager] = useState<UserData | null>(null);

    const { borderColorClass, isLandscape } = getGradeStyles(course.name);
    const [isProcessing, setIsProcessing] = useState(false);
    
    useEffect(() => {
        const fetchPersonnel = async () => {
            const allUsers = await getUsers();
            if (classData.instructorId) {
                const foundInstructor = allUsers.find(u => u.id === classData.instructorId);
                setInstructor(foundInstructor || null);
            }
            if (classData.trainingManagerId) {
                const foundManager = allUsers.find(u => u.id === classData.trainingManagerId);
                setTrainingManager(foundManager || null);
            }
        };
        fetchPersonnel();
    }, [classData.instructorId, classData.trainingManagerId]);

    useLayoutEffect(() => {
        const scaleContent = () => {
            const wrapper = certificateWrapperRef.current;
            const content = certificateContentRef.current;
            if (!wrapper || !content) return;

            const contentWidth = isLandscape ? 1123 : 794;
            const contentHeight = isLandscape ? 794 : 1123;
            
            const scaleX = wrapper.clientWidth / contentWidth;
            const scaleY = wrapper.clientHeight / contentHeight;
            const scale = Math.min(scaleX, scaleY);
            
            content.style.transform = `scale(${scale})`;
        };

        scaleContent();
        window.addEventListener('resize', scaleContent);
        
        return () => window.removeEventListener('resize', scaleContent);
    }, [isLandscape]);

    const handlePrint = () => {
        const printContentElement = certificateWrapperRef.current;
        if (!printContentElement) return;

        const orientation = isLandscape ? 'landscape' : 'portrait';

        const printWindow = window.open('', '_blank', 'height=800,width=1200');
        if (!printWindow) {
            alert('Please allow pop-ups for this website');
            return;
        }
        const styles = Array.from(document.styleSheets).map(styleSheet => {
            try { return Array.from(styleSheet.cssRules).map(rule => rule.cssText).join(''); } 
            catch (e) { return ''; }
        }).join('\n');
        
        const pageStyle = `@page { size: A4 ${orientation}; margin: 0; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .print-hidden-in-child { display: none !important; } .certificate-container-print { transform: scale(1) !important; width: 100% !important; height: 100% !important; display: block !important; } }`;
        
        printWindow.document.write(`<html><head><title>Print Certificate</title><style>${styles}${pageStyle}</style></head><body>`);
        printWindow.document.write(`<div class="certificate-container-print">${printContentElement.innerHTML}</div>`);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    };

    const handleDownload = async () => {
        const elementToCapture = certificateWrapperRef.current;
        if (!elementToCapture) return;

        setIsProcessing(true);
        
        const buttonsToHide = elementToCapture.querySelector('.print-hidden-in-child') as HTMLElement | null;
        if (buttonsToHide) buttonsToHide.style.display = 'none';
        
        try {
            // Temporarily remove transform for canvas capture
            const originalTransform = elementToCapture.style.transform;
            elementToCapture.style.transform = '';

            const canvas = await html2canvas(elementToCapture, {
                scale: 3, 
                backgroundColor: null,
                logging: false,
                useCORS: true,
                width: elementToCapture.offsetWidth,
                height: elementToCapture.offsetHeight,
            });
            
            elementToCapture.style.transform = originalTransform;
            if (buttonsToHide) buttonsToHide.style.display = '';

            const imgData = canvas.toDataURL('image/png');
            
            const pdf = new jsPDF({
                orientation: isLandscape ? 'landscape' : 'portrait',
                unit: 'mm',
                format: 'a4'
            });
            
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`Certificate-${student.studentName.replace(/\s/g, '-')}-${course.name}.pdf`);
        } catch (error) {
            console.error("Failed to download PDF", error);
            if (buttonsToHide) buttonsToHide.style.display = '';
        } finally {
            setIsProcessing(false);
        }
    };


    return (
        <div
            className="certificate-wrapper"
        >
            <div
                ref={certificateWrapperRef}
                data-student-name={student.studentName}
                className={cn(
                    "certificate-container relative bg-white shadow-lg overflow-hidden",
                    "print:shadow-none print:border-none",
                    isLandscape ? "aspect-[297/210]" : "aspect-[210/297]"
                )}
            >
                <div 
                    ref={certificateContentRef} 
                    className={cn(
                        "absolute origin-top-left",
                        isLandscape ? "w-[1123px] h-[794px]" : "w-[794px] h-[1123px]"
                    )}
                >
                    <div className={cn("absolute inset-0 border-[10px]", borderColorClass)}></div>
                    <div className={cn("absolute inset-[12px] border", borderColorClass)}></div>

                    <div className="relative z-10 flex h-full w-full flex-col items-center p-8 text-center text-black" style={{ fontFamily: 'serif' }}>
                        
                        <div className="absolute top-8 left-8 h-[105px] w-[105px]">
                            {companyDetails?.logoUrl ? (
                                <div className="relative w-full h-full">
                                    <Image src={companyDetails.logoUrl} alt="Company Logo" layout="fill" objectFit="contain" />
                                </div>
                            ) : (
                                <div className="relative w-full h-full">
                                    <Image src="https://placehold.co/100x100.png" alt="Cuitto Logo" layout="fill" objectFit="contain" data-ai-hint="logo africa" />
                                </div>
                            )}
                        </div>
                        
                        <header className="flex w-full flex-col items-center">
                            <div className="text-center">
                                <h1 className="font-bold tracking-wider" style={{fontFamily: '"Comic Sans MS", cursive, sans-serif', fontSize: '35px'}}>{companyDetails?.name || 'TRAINING ACADEMY'}</h1>
                                <p className="text-sm">PSIRA REG: {companyDetails?.psiraRegistrationNumber || 'N/A'}{companyDetails?.psiraTrainingNumber ? ` / ${companyDetails.psiraTrainingNumber}` : ''}</p>
                                <div className="flex justify-center items-center gap-2">
                                    <span className="text-yellow-500 font-black text-lg">///</span>
                                    <span className="text-yellow-500 font-black text-lg">\\\</span>
                                </div>
                                <p className="text-sm italic" style={{fontFamily: 'cursive'}}>Training The Nation</p>
                            </div>
                        </header>

                        <main className="flex flex-1 flex-col items-center justify-center space-y-3 pb-8 pt-4">
                            <p className="text-lg pt-8" style={{fontFamily: 'Calibri, sans-serif', fontSize: '21px'}}>This is to certify that</p>
                            <p className="text-lg font-bold" style={{fontFamily: 'sans-serif'}}>that</p>
                            <h2 className="text-2xl font-semibold">{student.studentName}</h2>
                            <p className="text-lg">{student.identityNumber}</p>
                            <p className="text-sm tracking-widest" style={{fontFamily: 'sans-serif'}}>ID. NO.</p>
                            
                            <p className="text-lg pt-2" style={{fontFamily: 'sans-serif'}}>Successfully completed a Security Officers Course</p>
                            <h3 className="text-4xl font-bold italic py-8">{course.name}</h3>

                             <div className="relative w-full mb-4 pl-[75.5px]">
                                <div className="grid grid-cols-2 gap-x-20 w-full max-w-lg">
                                    <div className="flex items-baseline gap-2">
                                        <p className="font-bold text-lg" style={{fontFamily: 'sans-serif'}}>From:</p>
                                        <p>{format(parseISO(classData.startDate), 'dd MMMM yyyy')}</p>
                                    </div>
                                    <div className="flex items-baseline gap-2">
                                        <p className="font-bold text-lg" style={{fontFamily: 'sans-serif'}}>To:</p>
                                        <p>{format(parseISO(classData.endDate), 'dd MMMM yyyy')}</p>
                                    </div>
                                </div>
                            </div>
                             <div className="pt-4 w-full">
                                <p className="text-lg italic mb-2">Subjects</p>
                                <div className="grid grid-cols-2 gap-x-32 text-left w-full max-w-lg mx-auto" style={{fontFamily: '"Comic Sans MS", cursive, sans-serif', fontSize: '15px'}}>
                                    <ul className="space-y-1">
                                        {(course.modules || []).slice(0, Math.ceil((course.modules || []).length / 2)).map(module => (
                                            <li key={module.id}>{module.name}</li>
                                        ))}
                                    </ul>
                                    <ul className="space-y-1">
                                    {(course.modules || []).slice(Math.ceil((course.modules || []).length / 2)).map(module => (
                                            <li key={module.id}>{module.name}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </main>
                        
                        <footer className="w-full mt-auto">
                            <div className="grid grid-cols-3 text-sm" style={{fontFamily: 'sans-serif'}}>
                                <div className="text-center mx-auto" style={{width: '200px'}}>
                                    <div className="h-10"></div>
                                    <p className="border-t border-dotted border-black pt-1">Instructor</p>
                                    <p>Psira No. {instructor?.psiraNumber || ''}</p>
                                </div>
                                <div></div>
                                <div className="text-center mx-auto" style={{width: '200px'}}>
                                    <div className="h-10"></div>
                                    <p className="border-t border-dotted border-black pt-1">Training Manager</p>
                                    <p>Psira No. {trainingManager?.psiraNumber || ''}</p>
                                </div>
                            </div>
                             <div className="absolute bottom-4 left-0 right-0 text-center">
                                <p className="text-[10px] text-gray-500">
                                    Certificate no.: {student.studentNumber?.replace(/stu/i, '') || ''} {classData.classIdNumber}
                                </p>
                            </div>
                        </footer>
                    </div>
                </div>
            </div>
             <div className="mt-4 flex items-center justify-end gap-2 print-hidden-in-child">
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

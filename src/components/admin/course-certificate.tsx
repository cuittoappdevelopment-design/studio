
'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import type { CompanyDetails } from '@/app/admin/dashboard/company/actions';
import type { ClassData, EnrolledStudent } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';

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
    const certificateRef = useRef<HTMLDivElement>(null);
    const { borderColorClass, isLandscape } = getGradeStyles(course.name);

    return (
        <div
            ref={certificateRef}
            data-student-name={student.studentName}
            className={cn(
                "certificate-container relative bg-white shadow-lg print:shadow-none print:border-none",
                isLandscape ? "aspect-[297/210]" : "aspect-[210/297]"
            )}
        >
            <div className={cn("absolute inset-0 border-[10px]", borderColorClass)}></div>
            <div className={cn("absolute inset-[12px] border", borderColorClass)}></div>

            <div className="relative z-10 flex h-full w-full flex-col items-center p-8 text-center text-black" style={{ fontFamily: 'serif' }}>
                <header className="flex w-full items-start justify-between">
                    <div className="relative h-[70px] w-[70px]">
                         <Image src="https://placehold.co/100x100.png" alt="Cuitto Logo" layout="fill" objectFit="contain" data-ai-hint="logo africa" />
                    </div>
                    <div className="text-center">
                        <h1 className="text-2xl font-bold tracking-wider" style={{fontFamily: 'sans-serif'}}>CUITTO TRAINING ACADEMY</h1>
                        <p className="text-sm">PSIRA REG: {companyDetails?.psiraRegistrationNumber || '329718/T366'}</p>
                        <div className="flex justify-center items-center gap-2">
                             <span className="text-yellow-500 font-black text-lg">///</span>
                             <span className="text-yellow-500 font-black text-lg">\\\</span>
                        </div>
                        <p className="text-sm italic" style={{fontFamily: 'cursive'}}>Training The Nation</p>
                    </div>
                    <div className="w-[70px]"></div>
                </header>

                <main className="flex flex-1 flex-col items-center justify-center space-y-3">
                    <p className="text-lg" style={{fontFamily: 'sans-serif'}}>This is to certify</p>
                    <p className="text-lg font-bold" style={{fontFamily: 'sans-serif'}}>that</p>
                    <h2 className="text-2xl font-semibold">{student.studentName}</h2>
                    <p className="text-lg">{student.identityNumber}</p>
                    <p className="text-sm tracking-widest" style={{fontFamily: 'sans-serif'}}>ID. NO.</p>
                    
                    <p className="text-lg pt-4" style={{fontFamily: 'sans-serif'}}>Successfully completed a Security Officers Course</p>
                    <h3 className="text-4xl font-bold italic">{course.name}</h3>

                    <div className="grid grid-cols-2 gap-x-8 pt-4 w-full max-w-md">
                        <div className="flex items-baseline gap-2">
                            <p className="font-bold text-lg" style={{fontFamily: 'sans-serif'}}>From:</p>
                            <p>{format(parseISO(classData.startDate), 'dd MMMM yyyy')}</p>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <p className="font-bold text-lg" style={{fontFamily: 'sans-serif'}}>To:</p>
                            <p>{format(parseISO(classData.endDate), 'dd MMMM yyyy')}</p>
                        </div>
                    </div>
                    
                </main>
                
                <footer className="w-full">
                    <p className="text-lg italic mb-2">Subjects</p>
                    <div className="grid grid-cols-2 text-left text-sm w-full max-w-lg mx-auto" style={{fontFamily: 'sans-serif'}}>
                        <ul className="space-y-1">
                            {(course.modules || []).slice(0, Math.ceil((course.modules || []).length / 2)).map(module => (
                                <li key={module.id}>{module.name}</li>
                            ))}
                        </ul>
                        <ul className="space-y-1 pl-4">
                           {(course.modules || []).slice(Math.ceil((course.modules || []).length / 2)).map(module => (
                                <li key={module.id}>{module.name}</li>
                            ))}
                        </ul>
                    </div>

                    <div className="grid grid-cols-2 mt-8 text-sm" style={{fontFamily: 'sans-serif'}}>
                        <div className="text-left">
                            <p className="border-t border-dotted border-black pt-1">Instructor</p>
                            <p>Psira No.</p>
                        </div>
                         <div className="text-right">
                            <p className="border-t border-dotted border-black pt-1">Training Manager</p>
                            <p>Psira No.</p>
                        </div>
                    </div>
                </footer>
            </div>
        </div>
    );
}

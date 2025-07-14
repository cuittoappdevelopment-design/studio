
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
    textColorClass: string;
    isLandscape: boolean;
} => {
    const upperCaseName = courseName.toUpperCase();
    if (upperCaseName.includes("GRADE E")) return { borderColorClass: "border-green-700", textColorClass: "text-green-700", isLandscape: false };
    if (upperCaseName.includes("GRADE D")) return { borderColorClass: "border-blue-700", textColorClass: "text-blue-700", isLandscape: false };
    if (upperCaseName.includes("GRADE C")) return { borderColorClass: "border-red-700", textColorClass: "text-red-700", isLandscape: false };
    if (upperCaseName.includes("GRADE B")) return { borderColorClass: "border-purple-700", textColorClass: "text-purple-700", isLandscape: false };
    if (upperCaseName.includes("GRADE A")) return { borderColorClass: "border-yellow-500", textColorClass: "text-yellow-500", isLandscape: false };
    if (upperCaseName.includes("AR")) return { borderColorClass: "border-gray-700", textColorClass: "text-gray-700", isLandscape: true };
    return { borderColorClass: "border-gray-800", textColorClass: "text-gray-800", isLandscape: false };
};


export default function CourseCertificate({ student, classData, course, companyDetails }: CourseCertificateProps) {
    const certificateRef = useRef<HTMLDivElement>(null);
    const { borderColorClass, isLandscape } = getGradeStyles(course.name);

    const certificateNumber = `CERT-${classData.classIdNumber}-${student.studentNumber}-${parseISO(classData.endDate).getFullYear()}`;

    return (
        <div
            ref={certificateRef}
            data-student-name={student.studentName}
            className={cn(
                "certificate-container relative bg-white shadow-lg print:shadow-none print:border-none",
                isLandscape ? "aspect-[297/210]" : "aspect-[210/297]"
            )}
        >
            <div className={cn("absolute inset-0 border-8", borderColorClass)}></div>
            <div className={cn("absolute inset-2 border", borderColorClass)}></div>

            <div className="relative z-10 flex h-full w-full flex-col items-center p-8 text-center text-black" style={{ fontFamily: 'serif' }}>
                 <header className="flex w-full flex-col items-center">
                    {companyDetails?.logoUrl && (
                        <Image src={companyDetails.logoUrl} alt="Company Logo" width={60} height={60} className="object-contain" />
                    )}
                    <h1 className="mt-2 text-3xl font-bold tracking-wider">{companyDetails?.appName || 'Training Academy'}</h1>
                    <p className="text-sm">{companyDetails?.name}</p>
                    <div className="mt-1 text-xs">
                        {companyDetails?.address && <p>{companyDetails.address}</p>}
                        <p>
                           {companyDetails?.registrationNumber && <span>Company Reg: {companyDetails.registrationNumber}</span>}
                           {companyDetails?.psiraRegistrationNumber && <span className="mx-2"> | </span>}
                           {companyDetails?.psiraRegistrationNumber && <span>PSIRA Reg: {companyDetails.psiraRegistrationNumber}</span>}
                           {companyDetails?.psiraTrainingNumber && <span className="mx-2"> | </span>}
                           {companyDetails?.psiraTrainingNumber && <span>PSIRA Training: {companyDetails.psiraTrainingNumber}</span>}
                        </p>
                    </div>
                </header>

                <main className="flex flex-1 flex-col items-center justify-center">
                    <p className="text-lg">This is to certify that</p>
                    <h2 className="my-2 text-4xl font-bold" style={{ fontFamily: 'Brush Script MT, cursive' }}>{student.studentName}</h2>
                    <p className="text-lg">has successfully completed the course</p>
                    <h3 className="my-2 text-2xl font-semibold">{course.name}</h3>

                    <div className="mt-4 w-full">
                        <p className="font-semibold">Course Subjects:</p>
                        <ul className="mt-1 columns-2 text-left text-xs">
                            {(course.modules || []).map(module => (
                                <li key={module.id} className="mb-1">{module.name}</li>
                            ))}
                        </ul>
                    </div>
                </main>
                
                <footer className="w-full pt-4">
                    <p className="text-sm">
                        Awarded on this {format(parseISO(classData.endDate), 'do')} day of {format(parseISO(classData.endDate), 'MMMM yyyy')}
                    </p>
                    <div className="mt-4 grid grid-cols-3 items-end gap-4 text-xs">
                        <div className="text-left">
                            <div className="mx-auto h-12 w-32 border-b-2 border-gray-400"></div>
                            <p className="mt-1">Administrator Signature</p>
                        </div>
                        <div className="text-center">
                             <p>Certificate No:</p>
                             <p className="font-mono">{certificateNumber}</p>
                        </div>
                        <div className="text-right">
                           <div className="mx-auto h-12 w-32 border-b-2 border-gray-400"></div>
                            <p className="mt-1">Instructor Signature</p>
                        </div>
                    </div>
                </footer>
            </div>
        </div>
    );
}

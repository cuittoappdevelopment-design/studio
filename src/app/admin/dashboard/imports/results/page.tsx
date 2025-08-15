
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import ResultsImportForm from '@/components/admin/imports/results-import-form';
import { getClasses } from '@/app/admin/dashboard/classes/actions';
import { getCourseById } from '@/app/admin/dashboard/courses/actions';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Label } from '@/components/ui/label';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import { getAllClassResults, type AllClassResults } from '@/app/admin/dashboard/classes/[id]/results/actions';

function PageSkeleton() {
    return (
        <div className="space-y-8">
            <Skeleton className="h-10 w-32" />
            <div>
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-5 w-3/4 mt-1" />
            </div>
             <div className="space-y-2 max-w-sm">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full" />
            </div>
        </div>
    );
}

export default function ImportResultsPage() {
    const [allClasses, setAllClasses] = useState<ClassData[]>([]);
    const [allResults, setAllResults] = useState<AllClassResults>({});
    const [selectedClassId, setSelectedClassId] = useState('');
    const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const [classesData, resultsData] = await Promise.all([
                getClasses(),
                getAllClassResults()
            ]);

            const completedClasses = classesData.filter(c => {
                try {
                    return new Date(c.endDate) < new Date();
                } catch {
                    return false;
                }
            });
            setAllClasses(completedClasses.sort((a,b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()));
            setAllResults(resultsData);
            setLoading(false);
        };
        fetchData();
    }, []);

    useEffect(() => {
        const fetchCourse = async () => {
            if (!selectedClassId) {
                setSelectedCourse(null);
                return;
            }
            const selectedClass = allClasses.find(c => c.id === selectedClassId);
            if (selectedClass) {
                const course = await getCourseById(selectedClass.courseId);
                setSelectedCourse(course);
            }
        };
        fetchCourse();
    }, [selectedClassId, allClasses]);

    const selectedClass = allClasses.find(c => c.id === selectedClassId);

    if (loading) {
        return (
            <div className="p-4 md:p-8 max-w-4xl mx-auto">
                <PageSkeleton />
            </div>
        )
    }

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="mb-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/dashboard/imports">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Imports
                        </Link>
                    </Button>
                </div>

                <div>
                    <h1 className="text-3xl font-bold font-headline">Import Student Results</h1>
                    <p className="text-muted-foreground mt-1">
                        Select a completed class, download the template, fill it out, and upload it to import results.
                    </p>
                </div>
                
                <div className="space-y-2 max-w-sm">
                    <Label htmlFor="class-select">Select a Completed Class</Label>
                    <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                        <SelectTrigger id="class-select">
                            <SelectValue placeholder="Select a class..." />
                        </SelectTrigger>
                        <SelectContent>
                            {allClasses.map(cls => {
                                const classResults = allResults[cls.id] || {};
                                const enrolledCount = cls.enrolledStudents.length;
                                const capturedCount = Object.keys(classResults).filter(studentId => 
                                    cls.enrolledStudents.some(s => s.studentId === studentId)
                                ).length;
                                const isFullyCaptured = enrolledCount > 0 && capturedCount >= enrolledCount;

                                return (
                                    <SelectItem key={cls.id} value={cls.id}>
                                         <div className="flex items-center justify-between w-full">
                                            <span>#{cls.classIdNumber} - {cls.courseName}</span>
                                            {isFullyCaptured && (
                                                <span className="flex items-center gap-1.5 text-green-600 ml-2">
                                                    <CheckCircle className="h-4 w-4" />
                                                    <span className="text-xs font-medium">Captured</span>
                                                </span>
                                            )}
                                        </div>
                                    </SelectItem>
                                );
                            })}
                        </SelectContent>
                    </Select>
                </div>
                
                {selectedClass && selectedCourse && (
                    <ResultsImportForm 
                        key={selectedClass.id} 
                        selectedClass={selectedClass} 
                        selectedCourse={selectedCourse} 
                    />
                )}
            </div>
        </div>
    );
}


'use client';

import { useState, useRef, useActionState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { FileSpreadsheet, FileUp, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { importGradeResults, type ResultsImportState } from '@/app/admin/dashboard/imports/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';
import { getClasses } from '@/app/admin/dashboard/classes/actions';
import { getCourses } from '@/app/admin/dashboard/courses/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { getAllClassResults, type AllClassResults } from '@/app/admin/dashboard/classes/[id]/results/actions';

const initialState: ResultsImportState = {
    message: null,
    error: null,
};

export default function GradeResultsImportForm() {
    const { toast } = useToast();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [allCourses, setAllCourses] = useState<Course[]>([]);
    const [allClasses, setAllClasses] = useState<ClassData[]>([]);
    const [allResults, setAllResults] = useState<AllClassResults>({});

    const [selectedGrade, setSelectedGrade] = useState('');
    const [selectedClasses, setSelectedClasses] = useState<ClassData[]>([]);

    const [isParsing, setIsParsing] = useState(false);
    const [parsedData, setParsedData] = useState<any[]>([]);
    const [fileError, setFileError] = useState<string | null>(null);

    const importAction = importGradeResults.bind(null);
    const [state, formAction] = useActionState(importAction, initialState);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const [courses, classes, results] = await Promise.all([
                getCourses(),
                getClasses(),
                getAllClassResults(),
            ]);
            setAllCourses(courses);
            setAllClasses(classes);
            setAllResults(results);
            setLoading(false);
        };
        fetchData();
    }, []);

    useEffect(() => {
        if (state.message) {
            toast({ title: 'Success', description: state.message });
            router.push(`/admin/dashboard/classes`);
        }
        if (state.error) {
            toast({ variant: 'destructive', title: 'Import Failed', description: state.error });
        }
    }, [state, toast, router]);

    const handleClassSelection = (classId: string, checked: boolean) => {
        if (checked) {
            const classToAdd = allClasses.find(c => c.id === classId);
            if (classToAdd) {
                setSelectedClasses(prev => [...prev, classToAdd]);
            }
        } else {
            setSelectedClasses(prev => prev.filter(c => c.id !== classId));
        }
    };
    
    const generateAndDownloadTemplate = () => {
        const courseForGrade = allCourses.find(c => c.courseCode === selectedGrade);
        if (!courseForGrade || selectedClasses.length === 0) return;

        const headers = ['Student Number', 'classIdNumber', 'classAssignmentId', ...(courseForGrade.modules || []).map(m => m.name)];

        const data: (string | number)[][] = [];
        selectedClasses.forEach(cls => {
            cls.enrolledStudents.forEach(student => {
                const finalMarkRow: (string | number)[] = [student.studentNumber || '', cls.classIdNumber, 1];
                (courseForGrade.modules || []).forEach(() => finalMarkRow.push(''));
                data.push(finalMarkRow);

                const practicalMarkRow: (string | number)[] = [student.studentNumber || '', cls.classIdNumber, 2];
                (courseForGrade.modules || []).forEach(() => practicalMarkRow.push(''));
                data.push(practicalMarkRow);
            });
        });

        const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, `Grade ${selectedGrade} Results`);
        XLSX.writeFile(workbook, `Results-Template-Grade-${selectedGrade}.xlsx`);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsParsing(true);
        setFileError(null);
        setParsedData([]);

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = new Uint8Array(event.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json(worksheet, { defval: null });
                
                if (json.length === 0) {
                    setFileError("The selected file is empty or in an incorrect format.");
                } else {
                    setParsedData(json);
                }
            } catch (err) {
                setFileError("Failed to parse the file. Please ensure it's a valid Excel file.");
                console.error(err);
            } finally {
                setIsParsing(false);
            }
        };
        reader.onerror = () => {
            setFileError("Failed to read the file.");
            setIsParsing(false);
        }
        reader.readAsArrayBuffer(file);
    };

    const gradeCodes = useMemo(() => [...new Set(allCourses.map(c => c.courseCode).filter(c => c && c.trim() !== ''))], [allCourses]);
    
    const classesForGrade = useMemo(() => {
        if (!selectedGrade) return [];
        return allClasses.filter(c => c.courseCode === selectedGrade && c.enrolledStudents.length > 0);
    }, [selectedGrade, allClasses]);

    if (loading) {
        return <Skeleton className="h-96 w-full" />;
    }

    return (
        <Card>
            <form action={formAction}>
                 <input type="hidden" name="resultsJson" value={JSON.stringify(parsedData)} />
                 <input type="hidden" name="classIdsJson" value={JSON.stringify(selectedClasses.map(c => c.id))} />
                <CardHeader>
                    <CardTitle>Bulk Import Setup</CardTitle>
                    <CardDescription>Select the grade and classes, then download the template or upload a completed file.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label>Step 1: Select Grade</Label>
                        <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                            <SelectTrigger><SelectValue placeholder="Select a grade..." /></SelectTrigger>
                            <SelectContent>
                                {gradeCodes.map(code => <SelectItem key={code} value={code!}>Grade {code}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>

                    {selectedGrade && (
                        <div className="space-y-2">
                            <Label>Step 2: Select Classes for Grade {selectedGrade}</Label>
                            <div className="border rounded-md p-4 max-h-60 overflow-y-auto space-y-2">
                                {classesForGrade.length > 0 ? (
                                    classesForGrade.map(cls => {
                                        const classResults = allResults[cls.id] || {};
                                        const enrolledCount = cls.enrolledStudents.length;
                                        const capturedCount = Object.keys(classResults).filter(studentId => 
                                            cls.enrolledStudents.some(s => s.studentId === studentId)
                                        ).length;
                                        const isFullyCaptured = enrolledCount > 0 && capturedCount >= enrolledCount;

                                        return (
                                            <div key={cls.id} className="flex items-center space-x-2">
                                                <Checkbox id={cls.id} onCheckedChange={(checked) => handleClassSelection(cls.id, Boolean(checked))} />
                                                <Label htmlFor={cls.id} className="font-normal cursor-pointer flex-1">
                                                    <div className="flex items-center justify-between w-full">
                                                        <span>#{cls.classIdNumber} - {cls.courseName} ({cls.enrolledStudents.length} students)</span>
                                                        {isFullyCaptured && (
                                                            <span className="flex items-center gap-1.5 text-green-600 ml-2">
                                                                <CheckCircle className="h-4 w-4" />
                                                                <span className="text-xs font-medium">Captured</span>
                                                            </span>
                                                        )}
                                                    </div>
                                                </Label>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <p className="text-sm text-muted-foreground">No classes with enrolled students found for this grade.</p>
                                )}
                            </div>
                        </div>
                    )}
                    
                    <Separator />

                    <div className="space-y-2">
                        <Label className="text-base font-semibold">Step 3: Download or Upload</Label>
                        <div className="flex gap-4">
                            <Button type="button" variant="secondary" onClick={generateAndDownloadTemplate} disabled={selectedClasses.length === 0}>
                                <FileSpreadsheet className="mr-2 h-4 w-4" />
                                Download Template for Selected ({selectedClasses.length})
                            </Button>
                        </div>
                         <div className="pt-2 space-y-2">
                            <Label htmlFor="results-file-input">Upload Completed File</Label>
                            <Input id="results-file-input" type="file" accept=".xlsx, .xls" onChange={handleFileChange} disabled={isParsing} />
                        </div>
                    </div>

                    {fileError && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>File Error</AlertTitle><AlertDescription>{fileError}</AlertDescription></Alert>}

                    {isParsing && <div className="flex items-center text-sm text-muted-foreground"><Loader2 className="mr-2 h-4 w-4 animate-spin" />Parsing file...</div>}

                    {parsedData.length > 0 && (
                        <div className="space-y-4">
                            <p className="text-sm">Found {parsedData.length} records. Here's a preview:</p>
                            <div className="max-h-64 overflow-y-auto border rounded-md">
                                <Table>
                                    <TableHeader><TableRow><TableHead>Student Number</TableHead><TableHead>classIdNumber</TableHead><TableHead>classAssignmentId</TableHead><TableHead>...</TableHead></TableRow></TableHeader>
                                    <TableBody>
                                        {parsedData.slice(0, 5).map((row, i) => (
                                            <TableRow key={i}>
                                                <TableCell>{row['Student Number']}</TableCell>
                                                <TableCell>{row['classIdNumber']}</TableCell>
                                                <TableCell>{row['classAssignmentId']}</TableCell>
                                                <TableCell>...</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    )}

                </CardContent>
                <CardFooter>
                    <Button type="submit" disabled={isParsing || parsedData.length === 0 || selectedClasses.length === 0}>
                        <FileUp className="mr-2 h-4 w-4" />
                        Import {parsedData.length > 0 ? parsedData.length : ''} Records
                    </Button>
                </CardFooter>
            </form>
        </Card>
    );
}

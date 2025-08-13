

'use client';

import { useState, useRef, useActionState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { FileSpreadsheet, FileUp, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { importResults, type ResultsImportState } from '@/app/admin/dashboard/imports/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';

const initialState: ResultsImportState = {
    message: null,
    error: null,
};

export default function ResultsImportForm({ selectedClass, selectedCourse }: { selectedClass: ClassData, selectedCourse: Course }) {
    const { toast } = useToast();
    const router = useRouter();
    const [isParsing, setIsParsing] = useState(false);
    const [parsedData, setParsedData] = useState<any[]>([]);
    const [fileError, setFileError] = useState<string | null>(null);

    const importAction = importResults.bind(null, selectedClass.id, selectedCourse.modules || []);
    const [state, formAction] = useActionState(importAction, initialState);

    useEffect(() => {
        if (state.message) {
            toast({ title: 'Success', description: state.message });
            router.push(`/admin/dashboard/classes/${selectedClass.id}/results`);
        }
        if (state.error) {
            toast({ variant: 'destructive', title: 'Import Failed', description: state.error });
        }
    }, [state, toast, router, selectedClass.id]);
    
    const generateAndDownloadTemplate = () => {
        const studentHeaders = ['Student ID', 'Student Name', 'Student Number'];
        const finalMarkHeaders: string[] = [];
        const practicalMarkHeaders: string[] = [];

        (selectedCourse.modules || []).forEach(module => {
            finalMarkHeaders.push(`${module.name} (T)`);
        });
        (selectedCourse.modules || []).forEach(module => {
            practicalMarkHeaders.push(`${module.name} (P)`);
        });

        const allHeaders = [...studentHeaders, ...finalMarkHeaders, ...practicalMarkHeaders];

        const data = selectedClass.enrolledStudents.map(student => {
            const row: any = {
                'Student ID': student.studentId,
                'Student Name': student.studentName,
                'Student Number': student.studentNumber,
            };
            return row;
        });

        const worksheet = XLSX.utils.json_to_sheet(data, { header: allHeaders });
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Results");

        XLSX.writeFile(workbook, `Results-Template-${selectedClass.courseName}.xlsx`);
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
                const json = XLSX.utils.sheet_to_json(worksheet, {
                    // This ensures that even empty cells are included as null/undefined
                    defval: null
                });
                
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

    const headers = parsedData.length > 0 ? Object.keys(parsedData[0]) : [];

    return (
        <Card>
            <form action={formAction}>
                 <input
                    type="hidden"
                    name="resultsJson"
                    value={JSON.stringify(parsedData)}
                />
                <CardHeader>
                    <CardTitle>Import for: {selectedClass.courseName}</CardTitle>
                    <CardDescription>
                        First, download the template. Then fill it out and upload it here.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {fileError && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>File Error</AlertTitle><AlertDescription>{fileError}</AlertDescription></Alert>}
                    {state.error && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Import Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>}

                    <Button type="button" variant="secondary" onClick={generateAndDownloadTemplate}>
                        <FileSpreadsheet className="mr-2 h-4 w-4" />
                        Download Pre-populated Template
                    </Button>
                    
                    <Separator />

                    <div className="space-y-2">
                        <Label htmlFor="results-file-input">Upload Completed Excel File (.xlsx)</Label>
                        <Input id="results-file-input" type="file" accept=".xlsx, .xls" onChange={handleFileChange} disabled={isParsing} />
                    </div>

                    {isParsing && <div className="flex items-center text-sm text-muted-foreground"><Loader2 className="mr-2 h-4 w-4 animate-spin" />Parsing file...</div>}

                     {parsedData.length > 0 && (
                        <div className="space-y-4">
                            <p className="text-sm">Found {parsedData.length} records. Here's a preview:</p>
                            <div className="max-h-64 overflow-y-auto border rounded-md">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            {headers.slice(0, 5).map(h => <TableHead key={h}>{h}</TableHead>)}
                                            {headers.length > 5 && <TableHead>...</TableHead>}
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {parsedData.slice(0, 5).map((row, i) => (
                                            <TableRow key={i}>
                                                {headers.slice(0, 5).map(h => <TableCell key={h}>{String(row[h] ?? '')}</TableCell>)}
                                                {headers.length > 5 && <TableCell>...</TableCell>}
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    )}
                </CardContent>
                <CardFooter>
                    <Button type="submit" disabled={isParsing || parsedData.length === 0}>
                        <FileUp className="mr-2 h-4 w-4" />
                        Import {parsedData.length > 0 ? parsedData.length : ''} Records
                    </Button>
                </CardFooter>
            </form>
        </Card>
    );
}

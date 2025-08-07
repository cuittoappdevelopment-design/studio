

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileUp, Loader2, AlertCircle, FileSpreadsheet, ArrowLeft } from 'lucide-react';
import { importUsers } from '@/app/admin/dashboard/imports/actions';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';

const expectedStudentHeaders = ["firstName", "surname", "email", "password", "identityNumber", "address", "cellNumber", "psiraNumber", "studentNumber", "createdAt"];

// Normalizes a header string to a consistent format (lowercase, no spaces/underscores)
const normalizeHeader = (header: string) => header.replace(/[\s_]/g, '').toLowerCase();

function ImportCard({ title, description, expectedHeaders, role }: { title: string, description: string, expectedHeaders: string[], role: 'student' | 'employee' }) {
    const { toast } = useToast();
    const [isParsing, setIsParsing] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [parsedData, setParsedData] = useState<any[]>([]);
    const [actualHeaders, setActualHeaders] = useState<string[]>([]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsParsing(true);
        setError(null);
        setParsedData([]);
        setActualHeaders([]);

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = new Uint8Array(event.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                
                // Get headers from the first row
                const rawHeaders: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 })[0] || [];
                setActualHeaders(rawHeaders);

                // Create a map of normalized headers to original headers
                const headerMap = new Map<string, string>();
                rawHeaders.forEach(h => headerMap.set(normalizeHeader(String(h)), String(h)));

                // Create a reverse map from expected fields to original file headers
                const expectedToActualMap = new Map<string, string>();
                expectedHeaders.forEach(expectedKey => {
                    const normalizedExpected = normalizeHeader(expectedKey);
                    if (headerMap.has(normalizedExpected)) {
                        expectedToActualMap.set(expectedKey, headerMap.get(normalizedExpected)!);
                    }
                });

                const json = XLSX.utils.sheet_to_json(worksheet, {
                    raw: false, // Ensures dates are parsed
                    dateNF: 'yyyy-mm-dd', // Formats dates into strings
                });

                // Standardize the keys in the parsed JSON data
                const standardizedJson = json.map(row => {
                    const newRow: { [key: string]: any } = {};
                    for (const [expectedKey, actualHeader] of expectedToActualMap.entries()) {
                         if (row.hasOwnProperty(actualHeader)) {
                            newRow[expectedKey] = row[actualHeader as keyof typeof row];
                        }
                    }
                    return newRow;
                });
                
                setParsedData(standardizedJson);
                 if (json.length === 0) {
                    setError("The selected file is empty or in an incorrect format.");
                }
            } catch (err) {
                setError("Failed to parse the file. Please ensure it's a valid Excel file.");
                console.error(err);
            } finally {
                setIsParsing(false);
            }
        };
        reader.onerror = () => {
            setError("Failed to read the file.");
            setIsParsing(false);
        }
        reader.readAsArrayBuffer(file);
    };

    const handleImport = async () => {
        if (parsedData.length === 0) return;
        setIsImporting(true);
        setError(null);

        const result = await importUsers(parsedData, role);
        
        if (result.error) {
            setError(result.error);
        } else {
            toast({
                title: 'Import Complete',
                description: result.message,
            });
        }
        setIsImporting(false);
    };

    const normalizedActualHeaders = new Set(actualHeaders.map(h => normalizeHeader(String(h))));
    const missingHeaders = expectedHeaders.filter(h => {
        const isOptional = ['password', 'identityNumber', 'address', 'cellNumber', 'psiraNumber', 'studentNumber', 'createdAt'].includes(h);
        if (isOptional) return false;
        return !normalizedActualHeaders.has(normalizeHeader(h));
    });


    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {error && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                <div className="space-y-2">
                    <Label htmlFor={`${role}-file-input`}>Excel File (.xlsx)</Label>
                    <Input id={`${role}-file-input`} type="file" accept=".xlsx" onChange={handleFileChange} disabled={isParsing || isImporting} />
                </div>
                {isParsing && <div className="flex items-center text-sm text-muted-foreground"><Loader2 className="mr-2 h-4 w-4 animate-spin" />Parsing file...</div>}
                
                {parsedData.length > 0 && (
                    <div className="space-y-4">
                        {missingHeaders.length > 0 && (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Missing Required Columns</AlertTitle>
                                <AlertDescription>Your file is missing the following required columns (or a close variant): {missingHeaders.join(', ')}</AlertDescription>
                            </Alert>
                        )}
                        <p className="text-sm">Found {parsedData.length} records. Here's a preview of the first 5 rows:</p>
                        <div className="max-h-64 overflow-y-auto border rounded-md">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        {expectedHeaders.map(h => <TableHead key={h}>{h}</TableHead>)}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {parsedData.slice(0, 5).map((row, i) => (
                                        <TableRow key={i}>
                                            {expectedHeaders.map(h => <TableCell key={h}>{row[h]}</TableCell>)}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                )}
            </CardContent>
            <CardFooter>
                 <Button onClick={handleImport} disabled={isParsing || isImporting || parsedData.length === 0 || missingHeaders.length > 0}>
                    {isImporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileUp className="mr-2 h-4 w-4" />}
                    Import {parsedData.length > 0 ? parsedData.length : ''} Records
                </Button>
            </CardFooter>
        </Card>
    )
}

export default function ImportsPage() {
    const generateAndDownloadTemplate = () => {
        const worksheet = XLSX.utils.aoa_to_sheet([expectedStudentHeaders]);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Students");
        XLSX.writeFile(workbook, `Student-Import-Template.xlsx`);
    };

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

                <div className="space-y-2">
                    <Button onClick={generateAndDownloadTemplate} variant="outline">
                        <FileSpreadsheet className="mr-2 h-4 w-4" />Download Student Import Template
                    </Button>
                </div>
                
                <ImportCard 
                    title="Import Students"
                    description={`Upload an Excel (.xlsx) file with student data. Required columns are: ${["firstName", "surname", "email"].join(', ')}. The other columns are optional. Column names are flexible.`}
                    expectedHeaders={expectedStudentHeaders}
                    role="student"
                />

            </div>
        </div>
    );
}

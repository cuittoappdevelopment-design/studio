

'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { FileSpreadsheet, FileUp, Loader2, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { importAndAllocatePayments } from '@/app/admin/dashboard/imports/actions';
import { useToast } from '@/hooks/use-toast';
import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { Separator } from '@/components/ui/separator';

const expectedHeaders = ["paymentNumber", "studentNumber", "classIdNumber", "courseCode", "allocatedAt", "courseAmount", "psiraAmount", "courseCancelled"];


const normalizeHeader = (header: string) => header.replace(/[\s_]/g, '').toLowerCase();

export default function PaymentAllocationsImportForm({ router }: { router: AppRouterInstance }) {
    const { toast } = useToast();
    const [isParsing, setIsParsing] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [parsedData, setParsedData] = useState<any[]>([]);
    const [fileError, setFileError] = useState<string | null>(null);
    const [actualHeaders, setActualHeaders] = useState<string[]>([]);
    
    const generateAndDownloadTemplate = () => {
        const worksheet = XLSX.utils.aoa_to_sheet([expectedHeaders]);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Allocations");
        XLSX.writeFile(workbook, `PaymentAllocations-Template.xlsx`);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsParsing(true);
        setFileError(null);
        setParsedData([]);
        setActualHeaders([]);

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = new Uint8Array(event.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array', cellDates: true });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                
                const rawHeaders: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 })[0] || [];
                setActualHeaders(rawHeaders);

                const headerMap = new Map<string, string>();
                rawHeaders.forEach(h => headerMap.set(normalizeHeader(String(h)), String(h)));

                const expectedToActualMap = new Map<string, string>();
                expectedHeaders.forEach(expectedKey => {
                    const normalizedExpected = normalizeHeader(expectedKey);
                    if (headerMap.has(normalizedExpected)) {
                        expectedToActualMap.set(expectedKey, headerMap.get(normalizedExpected)!);
                    }
                });
                
                const json = XLSX.utils.sheet_to_json(worksheet, {
                     raw: false,
                });
                
                if (json.length === 0) {
                    setFileError("The selected file is empty or in an incorrect format.");
                } else {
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
    
    const handleImportClick = async () => {
        setIsImporting(true);
        const result = await importAndAllocatePayments(parsedData);
        if (result.message) {
            toast({ title: 'Success', description: result.message });
            router.push(`/admin/dashboard/finance`);
        }
        if (result.error) {
            toast({ variant: 'destructive', title: 'Import Failed', description: <pre className="whitespace-pre-wrap">{result.error}</pre> });
        }
        setIsImporting(false);
    };

    const normalizedActualHeaders = new Set(actualHeaders.map(h => normalizeHeader(String(h))));
    const requiredHeaders = ["paymentNumber", "studentNumber", "classIdNumber", "courseCode"];
    const missingHeaders = requiredHeaders.filter(h => !normalizedActualHeaders.has(normalizeHeader(h)));

    return (
        <Card>
            <CardHeader>
                <CardTitle>Import Allocation & Enrollment Data</CardTitle>
                <CardDescription>
                    Follow the steps below to bulk upload allocation and enrollment records.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {fileError && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>File Error</AlertTitle><AlertDescription>{fileError}</AlertDescription></Alert>}

                <div className="space-y-2">
                    <Label className="text-base font-semibold">Step 1: Download Template</Label>
                    <p className="text-sm text-muted-foreground">Download the Excel template. All codes and numbers must match existing records in the system. Optional columns can be left blank. To unenroll a student, enter "cancelled" in the `courseCancelled` column.</p>
                    <Button type="button" variant="secondary" onClick={generateAndDownloadTemplate}>
                        <FileSpreadsheet className="mr-2 h-4 w-4" />
                        Download Template
                    </Button>
                </div>
                
                <Separator />

                <div className="space-y-2">
                    <Label className="text-base font-semibold">Step 2: Upload Completed File</Label>
                    <p className="text-sm text-muted-foreground">Upload the completed file. The system will process each row to allocate a payment and enroll the student, or process a cancellation.</p>
                    <Input id="allocations-file-input" type="file" accept=".xlsx, .xls" onChange={handleFileChange} disabled={isParsing} />
                </div>

                {isParsing && <div className="flex items-center text-sm text-muted-foreground"><Loader2 className="mr-2 h-4 w-4 animate-spin" />Parsing file...</div>}

                 {parsedData.length > 0 && (
                    <div className="space-y-4">
                        <Label className="text-base font-semibold">Step 3: Preview & Import</Label>
                         {missingHeaders.length > 0 && (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Missing Columns</AlertTitle>
                                <AlertDescription>Your file is missing the following required columns (or a close variant): {missingHeaders.join(', ')}</AlertDescription>
                            </Alert>
                        )}
                        <p className="text-sm">Found {parsedData.length} records. Here's a preview:</p>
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
                                            {expectedHeaders.map(h => <TableCell key={h}>{row[h] instanceof Date ? row[h].toLocaleDateString() : String(row[h] ?? '')}</TableCell>)}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                )}
            </CardContent>
            <CardFooter>
                <Button onClick={handleImportClick} disabled={isParsing || isImporting || parsedData.length === 0 || missingHeaders.length > 0}>
                    {isImporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileUp className="mr-2 h-4 w-4" />}
                    Import {parsedData.length > 0 ? parsedData.length : ''} Records
                </Button>
            </CardFooter>
        </Card>
    );
}

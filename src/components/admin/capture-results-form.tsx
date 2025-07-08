
'use client';

import { useActionState, useState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Loader2, Save, AlertCircle, CheckCircle, Camera, Upload, Printer, Eye } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { saveResults, type ResultsSaveState, type SavedResult } from '@/app/admin/dashboard/classes/[id]/results/actions';
import { scanResultSheet, type ScanResultSheetOutput } from '@/ai/flows/result-sheet-scanner';
import type { ClassData, EnrolledStudent } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '../ui/table';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';


const initialState: ResultsSaveState = {
  message: null,
  error: null,
};

type FormProps = {
    classData: ClassData;
    course: Course;
    savedResults: Record<string, SavedResult>;
    student: EnrolledStudent;
    onSaveSuccess: () => void;
}

const calculateModuleAverage = (finalMarkStr: string | number, practicalMarkStr: string | number): string => {
    const finalMark = parseFloat(String(finalMarkStr));
    const practicalMark = parseFloat(String(practicalMarkStr));

    const marks = [];
    if (!isNaN(finalMark) && finalMark >= 60 && finalMark <= 100) marks.push(finalMark);
    if (!isNaN(practicalMark) && practicalMark >= 60 && practicalMark <= 100) marks.push(practicalMark);

    if (marks.length === 0) return 'N/A';
    
    const sum = marks.reduce((acc, mark) => acc + mark, 0);
    const average = sum / marks.length;
    return average.toFixed(2);
};

const calculateStudentAverage = (moduleMarks: Record<string, { finalMark: string | number; practicalMark: string | number }>): string => {
    const moduleAverages = Object.values(moduleMarks).map(marks => {
        const avg = calculateModuleAverage(marks.finalMark, marks.practicalMark);
        return avg !== 'N/A' ? parseFloat(avg) : null;
    }).filter(avg => avg !== null) as number[];
    
    if (moduleAverages.length === 0) return 'N/A';

    const sum = moduleAverages.reduce((acc, avg) => acc + avg, 0);
    const totalAverage = sum / moduleAverages.length;
    return totalAverage.toFixed(2);
};

const calculateMarkTypeAverage = (moduleMarks: Record<string, { finalMark: string | number; practicalMark: string | number }>, markType: 'finalMark' | 'practicalMark'): string => {
    const marksList = Object.values(moduleMarks)
        .map(marks => {
            const markValue = parseFloat(String(marks[markType]));
            return !isNaN(markValue) && markValue >= 60 && markValue <= 100 ? markValue : null;
        })
        .filter(mark => mark !== null) as number[];

    if (marksList.length === 0) return 'N/A';

    const sum = marksList.reduce((acc, mark) => acc + mark, 0);
    const average = sum / marksList.length;
    return average.toFixed(2);
};

function SubmitButton({ studentName }: { studentName: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving Results...
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save Results for {studentName}
        </>
      )}
    </Button>
  );
}

export default function CaptureResultsForm({ classData, course, savedResults, student, onSaveSuccess }: FormProps) {
    const { toast } = useToast();
    const saveAction = saveResults.bind(null, classData.id, course.modules || []);
    const [state, formAction] = useActionState(saveAction, initialState);

    // Form state
    const [marks, setMarks] = useState<Record<string, Record<string, { finalMark: string | number, practicalMark: string | number }>>>(() => {
        const initialMarks: Record<string, Record<string, { finalMark: string | number, practicalMark: string | number }>> = {};
        initialMarks[student.studentId] = {};
        const studentSavedResults = savedResults[student.studentId];

        (course.modules || []).forEach(module => {
             initialMarks[student.studentId][module.id] = {
                 finalMark: studentSavedResults?.modules?.[module.id]?.finalMark ?? '',
                 practicalMark: studentSavedResults?.modules?.[module.id]?.practicalMark ?? '',
             };
        });
        return initialMarks;
    });

    // Scanner state
    const [isScanVisible, setIsScanVisible] = useState(false);
    const [scannedData, setScannedData] = useState<ScanResultSheetOutput | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isIdViewVisible, setIsIdViewVisible] = useState(false);
    const [capturedImageUri, setCapturedImageUri] = useState<string | null>(null);
    const [zoomLevel, setZoomLevel] = useState([1]);
    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (state.message) {
            onSaveSuccess();
        }
    }, [state.message, onSaveSuccess]);

    const handleMarkChange = (moduleId: string, markType: 'finalMark' | 'practicalMark', value: string) => {
        setMarks(prev => ({
            ...prev,
            [student.studentId]: {
                ...prev[student.studentId],
                [moduleId]: {
                    ...prev[student.studentId][moduleId],
                    [markType]: value,
                }
            }
        }));
    };
    
    useEffect(() => {
        const getCameraPermission = async () => {
          if (!isScanVisible) return;
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
            setHasCameraPermission(true);
            if (videoRef.current) videoRef.current.srcObject = stream;
          } catch (error) {
            setHasCameraPermission(false);
            toast({ variant: 'destructive', title: 'Camera Access Denied' });
            setIsScanVisible(false);
          }
        };
        getCameraPermission();
        return () => {
            if (videoRef.current?.srcObject) {
                (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
            }
        }
    }, [isScanVisible, toast]);

    const processScan = async (dataUri: string) => {
        setIsScanning(true);
        setCapturedImageUri(dataUri);
        try {
            const modulesForAI = (course.modules || []).map(m => ({ id: m.id, name: m.name }));
            const result = await scanResultSheet({
                imageDataUri: dataUri,
                expectedStudentName: student.studentName,
                expectedStudentNumber: student.studentNumber,
                expectedIdentityNumber: student.identityNumber,
                courseModules: modulesForAI,
            });

            if (!result.isMatch) {
                const extractedId = result.extractedIdentityNumber || result.extractedStudentNumber;
                toast({
                    variant: 'destructive',
                    title: 'Student Mismatch',
                    description: `The scanned sheet appears to be for ${result.extractedStudentName} (${extractedId || 'no ID found'}), not the selected student.`,
                });
                return;
            }

            setScannedData(result);
            toast({
                title: 'Scan Successful',
                description: 'Review the extracted data and populate the form.',
            });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Scan Failed', description: 'Could not extract information. Please try again or enter manually.' });
        } finally {
            setIsScanning(false);
            setIsScanVisible(false);
        }
    };

    const handleCaptureAndScan = async () => {
        if (!videoRef.current || !canvasRef.current) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d')?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const dataUri = canvas.toDataURL('image/png');
        await processScan(dataUri);
    };

    const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        const reader = new FileReader();
        reader.onload = async (readEvent) => {
            await processScan(readEvent.target?.result as string);
            setIsUploading(false);
        };
        reader.readAsDataURL(file);
    };
    
    const handlePopulateForm = () => {
        if (!scannedData) return;
        let populatedCount = 0;
        scannedData.results.forEach(result => {
            const targetModule = (course.modules || []).find(m => m.id === result.moduleId);
            if (targetModule) {
                if (result.finalMark !== undefined && result.finalMark !== null) {
                    handleMarkChange(result.moduleId, 'finalMark', String(result.finalMark));
                    populatedCount++;
                }
                 if (result.practicalMark !== undefined && result.practicalMark !== null) {
                    handleMarkChange(result.moduleId, 'practicalMark', String(result.practicalMark));
                    populatedCount++;
                }
            }
        });
        toast({ title: 'Form Populated', description: `Successfully populated ${populatedCount} marks.` });
        setScannedData(null);
    };

    if (!course.modules || course.modules.length === 0) {
        return <Card><CardHeader><CardTitle>No Modules</CardTitle><CardDescription>This course has no modules to capture results for.</CardDescription></CardHeader></Card>;
    }
    
    const studentMarks = marks[student.studentId] || {};
    const finalMarksAverage = calculateMarkTypeAverage(studentMarks, 'finalMark');
    const practicalMarksAverage = calculateMarkTypeAverage(studentMarks, 'practicalMark');
    const studentAverage = calculateStudentAverage(studentMarks);

    return (
        <>
        <form action={formAction} className="space-y-6">
             <input type="hidden" name="resultSheetImageUri" value={capturedImageUri || ''} />
             {state?.error && (
                <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>
            )}
            {state?.message && (
                <Alert variant="default" className="bg-green-50 border-green-200 text-green-800"><CheckCircle className="h-4 w-4" /><AlertTitle>Success</AlertTitle><AlertDescription>{state.message}</AlertDescription></Alert>
            )}
            
            {scannedData && (
                <Alert variant="default" className="bg-blue-50 border-blue-200 text-blue-800">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Scan Results Ready</AlertTitle>
                    <AlertDescription>
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-2">
                            <div className="space-y-1">
                                <p>Extracted marks for {scannedData.extractedStudentName}. Review the data and populate the form.</p>
                                <ul className="list-disc pl-5 mt-2 text-xs">
                                    {scannedData.results.map(r => (
                                        <li key={r.moduleId}>{r.moduleName}: Final ({r.finalMark ?? 'N/A'}), Practical ({r.practicalMark ?? 'N/A'})</li>
                                    ))}
                                </ul>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2 mt-2 sm:mt-0">
                                <Button type="button" variant="outline" size="sm" onClick={() => setIsIdViewVisible(true)}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Sheet
                                </Button>
                                <Button type="button" size="sm" onClick={handlePopulateForm}>Populate Form</Button>
                            </div>
                        </div>
                    </AlertDescription>
                </Alert>
            )}

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>{student.studentName}</CardTitle>
                            <CardDescription>{student.studentNumber}</CardDescription>
                        </div>
                         <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button type="button" variant="outline" disabled={isScanning || isUploading}>
                                    {isScanning || isUploading ? ( <Loader2 className="mr-2 h-4 w-4 animate-spin" /> ) : ( <Camera className="mr-2 h-4 w-4" /> )}
                                    <span>{isScanning ? 'Scanning...' : isUploading ? 'Uploading...' : 'Scan Sheet'}</span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuItem onSelect={() => setIsScanVisible(true)}><Camera className="mr-2 h-4 w-4" /><span>Use Camera</span></DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}><Upload className="mr-2 h-4 w-4" /><span>Upload from Computer</span></DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}><Printer className="mr-2 h-4 w-4" /><span>Upload from Scanner/Printer</span></DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader><TableRow><TableHead>Module</TableHead><TableHead className="text-center w-[100px]">Final Mark</TableHead><TableHead className="text-center w-[100px]">Practical Mark</TableHead><TableHead className="text-center w-[80px]">Average</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {course.modules?.map(module => {
                                const moduleMarks = studentMarks[module.id] || { finalMark: '', practicalMark: '' };
                                const moduleAverage = calculateModuleAverage(moduleMarks.finalMark, moduleMarks.practicalMark);
                                return (
                                    <TableRow key={module.id}>
                                        <TableCell className="font-medium text-sm">{module.name}</TableCell>
                                        <TableCell className="text-right">
                                            <Input type="number" name={`results[${student.studentId}][${module.id}][finalMark]`} value={marks[student.studentId]?.[module.id]?.finalMark ?? ''} onChange={(e) => handleMarkChange(module.id, 'finalMark', e.target.value)} className="w-20 text-center mx-auto" min="60" max="100" step="0.01" placeholder="-" />
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Input type="number" name={`results[${student.studentId}][${module.id}][practicalMark]`} value={marks[student.studentId]?.[module.id]?.practicalMark ?? ''} onChange={(e) => handleMarkChange(module.id, 'practicalMark', e.target.value)} className="w-20 text-center mx-auto" min="60" max="100" step="0.01" placeholder="-" />
                                        </TableCell>
                                        <TableCell className="text-center font-mono font-semibold">
                                            <span className={cn(parseFloat(moduleAverage) < 60 && 'text-destructive', parseFloat(moduleAverage) >= 60 && 'text-green-600')}>{moduleAverage}</span>
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                        <TableFooter>
                            <TableRow className="bg-muted/50 hover:bg-muted/50">
                                <TableHead className="text-right font-semibold">Averages</TableHead>
                                <TableCell className="text-center font-mono font-semibold"><span className={cn(parseFloat(finalMarksAverage) < 60 && 'text-destructive', parseFloat(finalMarksAverage) >= 60 && 'text-green-600')}>{finalMarksAverage}</span></TableCell>
                                <TableCell className="text-center font-mono font-semibold"><span className={cn(parseFloat(practicalMarksAverage) < 60 && 'text-destructive', parseFloat(practicalMarksAverage) >= 60 && 'text-green-600')}>{practicalMarksAverage}</span></TableCell>
                                <TableCell className="text-center font-mono font-bold text-lg"><span className={cn(parseFloat(studentAverage) < 60 && 'text-destructive', parseFloat(studentAverage) >= 60 && 'text-green-600')}>{studentAverage}</span></TableCell>
                            </TableRow>
                        </TableFooter>
                    </Table>
                </CardContent>
            </Card>

            <div className="flex justify-end pt-4">
                <SubmitButton studentName={student.studentName} />
            </div>
        </form>

        <input type="file" ref={fileInputRef} onChange={handleFileScan} className="hidden" accept="image/*" />

        <Dialog open={isScanVisible} onOpenChange={setIsScanVisible}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Scan Result Sheet</DialogTitle>
                    <DialogDescription>Position the sheet within the frame and capture.</DialogDescription>
                </DialogHeader>
                <div className="relative">
                    <video ref={videoRef} className="w-full aspect-video rounded-md bg-muted" autoPlay muted playsInline />
                    <canvas ref={canvasRef} className="hidden" />
                    {hasCameraPermission === false && <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-md"><p className="text-white">Camera access denied.</p></div>}
                </div>
                <DialogFooter>
                    <Button variant="secondary" onClick={() => setIsScanVisible(false)} disabled={isScanning}>Cancel</Button>
                    <Button onClick={handleCaptureAndScan} disabled={!hasCameraPermission || isScanning}>
                        {isScanning ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Scanning...</> : <><Camera className="mr-2 h-4 w-4" />Capture & Scan</>}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        
        <Dialog open={isIdViewVisible} onOpenChange={setIsIdViewVisible}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Scanned Result Sheet</DialogTitle>
                    <DialogDescription>
                        Review the scanned sheet. Use the slider to zoom in and out.
                    </DialogDescription>
                </DialogHeader>
                <div className="p-4 border rounded-md w-full h-96 overflow-auto bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={capturedImageUri || ''}
                        alt="Scanned Sheet"
                        className="transition-transform duration-200 origin-top-left"
                        style={{ transform: `scale(${zoomLevel[0]})` }}
                    />
                </div>
                <DialogFooter className="sm:justify-start">
                    <div className="flex items-center gap-4 w-full">
                        <Label>Zoom</Label>
                        <Slider
                            defaultValue={[1]}
                            value={zoomLevel}
                            onValueChange={setZoomLevel}
                            min={0.5}
                            max={3}
                            step={0.1}
                        />
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        </>
    );
}

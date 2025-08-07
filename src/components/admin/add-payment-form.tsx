

'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Wallet, AlertCircle, CheckCircle, Calendar as CalendarIcon, Camera, Upload, Printer, Eye } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addPayment, type PaymentActionState } from '@/app/admin/dashboard/finance/actions';
import type { UserData } from '@/app/admin/dashboard/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, parse, isValid } from 'date-fns';
import { cn } from '@/lib/utils';
import { Textarea } from '../ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { scanPaymentSlip, type ScanPaymentSlipOutput } from '@/ai/flows/payment-slip-scanner';
import { useToast } from '@/hooks/use-toast';
import { Slider } from '../ui/slider';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Combobox } from '../ui/combobox';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Recording Payment...
        </>
      ) : (
        <>
          <Wallet className="mr-2 h-4 w-4" />
          Record Payment
        </>
      )}
    </Button>
  );
}

const initialState: PaymentActionState = {
  message: null,
  error: null,
};

type AddPaymentFormProps = {
    students: UserData[];
}

export default function AddPaymentForm({ students }: AddPaymentFormProps) {
    const router = useRouter();
    const { toast } = useToast();
    const [state, formAction] = useActionState(addPayment, initialState);
    
    // Form State
    const [selectedStudentId, setSelectedStudentId] = useState<string | undefined>();
    const [paymentDate, setPaymentDate] = useState<Date | undefined>(new Date());
    const [amount, setAmount] = useState('');
    const [bankRef, setBankRef] = useState('');
    const [companyRef, setCompanyRef] = useState('');

    // Scanner State
    const [isScanVisible, setIsScanVisible] = useState(false);
    const [isSheetViewVisible, setIsSheetViewVisible] = useState(false);
    const [scannedData, setScannedData] = useState<ScanPaymentSlipOutput | null>(null);
    const [capturedImageUri, setCapturedImageUri] = useState<string | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const [zoomLevel, setZoomLevel] = useState([1]);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (state.message) {
            router.push('/admin/dashboard/finance');
        }
    }, [state.message, router]);
    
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
            const result = await scanPaymentSlip({ photoDataUri: dataUri });
            setScannedData(result);
            toast({ title: 'Scan Successful', description: 'Review the extracted data and populate the form.' });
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
        await processScan(canvas.toDataURL('image/png'));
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
        
        let studentFound = false;
        if (scannedData.studentNumber) {
            const student = students.find(s => s.studentNumber === scannedData.studentNumber);
            if (student) {
                setSelectedStudentId(student.id);
                studentFound = true;
            }
        }
        if (!studentFound && scannedData.studentName) {
            const student = students.find(s => s.name.toLowerCase() === scannedData.studentName?.toLowerCase());
            if (student) {
                setSelectedStudentId(student.id);
                studentFound = true;
            }
        }
        
        if (scannedData.amount) setAmount(String(scannedData.amount));
        if (scannedData.bankReference) setBankRef(scannedData.bankReference);
        if (scannedData.companyReference) setCompanyRef(scannedData.companyReference);
        if (scannedData.paymentDate) {
            const parsedDate = parse(scannedData.paymentDate, 'yyyy-MM-dd', new Date());
            if(isValid(parsedDate)) setPaymentDate(parsedDate);
        }

        toast({ title: 'Form Populated', description: `Data has been filled in. Student ${studentFound ? 'was matched.' : 'not found, please select manually.'}` });
        setScannedData(null);
    };

    const studentOptions = students.map(student => ({
        value: student.id,
        label: `${student.name} (${student.studentNumber})`,
    }));

    return (
        <>
        <Card>
            <form action={formAction}>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                        <div>
                            <CardTitle>Record New Payment</CardTitle>
                            <CardDescription>
                                Log a new payment received from a student. You can allocate it to courses later.
                            </CardDescription>
                        </div>
                         <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button type="button" variant="outline" disabled={isScanning || isUploading}>
                                    {isScanning || isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Camera className="mr-2 h-4 w-4" />}
                                    <span>{isScanning ? 'Scanning...' : isUploading ? 'Uploading...' : 'Scan Slip'}</span>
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
                <CardContent className="space-y-6">
                    {state?.error && (
                        <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>
                    )}
                    
                    {scannedData && (
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Scan Results Ready</AlertTitle>
                            <AlertDescription>
                                <div className="flex flex-col sm:flex-row justify-between items-start gap-2">
                                <p>Review the extracted data and populate the form.</p>
                                <div className="flex gap-2">
                                    <Button type="button" size="sm" onClick={handlePopulateForm}>Populate Form</Button>
                                </div>
                                </div>
                            </AlertDescription>
                        </Alert>
                    )}
                    
                    <input type="hidden" name="paymentSlipDataUri" value={capturedImageUri || ''} />
                                        
                    <div className="space-y-2">
                        <Label htmlFor="studentId">Student</Label>
                        <input type="hidden" name="studentId" value={selectedStudentId || ''} />
                        <Combobox
                            options={studentOptions}
                            value={selectedStudentId}
                            onSelect={setSelectedStudentId}
                            placeholder="Select a student..."
                            searchPlaceholder="Search students..."
                        />
                        {state.errors?.studentId && <p className="text-sm font-medium text-destructive">{state.errors.studentId[0]}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div className="space-y-2">
                           <Label htmlFor="amount">Amount</Label>
                           <Input id="amount" name="amount" type="number" placeholder="0.00" required step="0.01" value={amount} onChange={e => setAmount(e.target.value)} />
                           {state.errors?.amount && <p className="text-sm font-medium text-destructive">{state.errors.amount[0]}</p>}
                       </div>
                       <div className="space-y-2">
                           <Label htmlFor="paymentDate">Payment Date</Label>
                           <Input type="hidden" name="paymentDate" value={paymentDate ? format(paymentDate, 'yyyy-MM-dd') : ''} />
                           <Popover>
                               <PopoverTrigger asChild><Button id="paymentDate" variant={"outline"} className={cn("w-full justify-start text-left font-normal", !paymentDate && "text-muted-foreground")}><CalendarIcon className="mr-2 h-4 w-4" />{paymentDate ? format(paymentDate, "PPP") : <span>Pick a date</span>}</Button></PopoverTrigger>
                               <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={paymentDate} onSelect={setPaymentDate} initialFocus /></PopoverContent>
                           </Popover>
                           {state.errors?.paymentDate && <p className="text-sm font-medium text-destructive">{state.errors.paymentDate[0]}</p>}
                       </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="paymentMethod">Payment Method</Label>
                        <Select name="paymentMethod" required>
                            <SelectTrigger id="paymentMethod"><SelectValue placeholder="Select a method" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Cash">Cash</SelectItem><SelectItem value="Card">Card</SelectItem><SelectItem value="Bank Transfer">Bank Transfer</SelectItem><SelectItem value="Deposito">Deposito</SelectItem><SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                        {state.errors?.paymentMethod && <p className="text-sm font-medium text-destructive">{state.errors.paymentMethod[0]}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Textarea id="notes" name="notes" placeholder="e.g., Invoice #1234, Course Fee" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div className="space-y-2">
                           <Label htmlFor="bankReference">Bank Reference</Label>
                           <Input id="bankReference" name="bankReference" placeholder="e.g., BR12345" required value={bankRef} onChange={e => setBankRef(e.target.value)} />
                           {state.errors?.bankReference && <p className="text-sm font-medium text-destructive">{state.errors.bankReference[0]}</p>}
                       </div>
                       <div className="space-y-2">
                           <Label htmlFor="companyReference">Company Reference</Label>
                           <Input id="companyReference" name="companyReference" placeholder="e.g., CR67890" required value={companyRef} onChange={e => setCompanyRef(e.target.value)} />
                           {state.errors?.companyReference && <p className="text-sm font-medium text-destructive">{state.errors.companyReference[0]}</p>}
                       </div>
                    </div>
                    {capturedImageUri && (
                        <div className="space-y-2">
                            <Label>Payment Slip</Label>
                            <div>
                                <Button type="button" variant="secondary" onClick={() => setIsSheetViewVisible(true)}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Scanned Slip
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
                <CardFooter><SubmitButton /></CardFooter>
            </form>
        </Card>

        <input type="file" ref={fileInputRef} onChange={handleFileScan} className="hidden" accept="image/*" />

        <Dialog open={isScanVisible} onOpenChange={setIsScanVisible}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader><DialogTitle>Scan Payment Slip</DialogTitle><DialogDescription>Position the slip within the frame and capture.</DialogDescription></DialogHeader>
                <div className="relative"><video ref={videoRef} className="w-full aspect-video rounded-md bg-muted" autoPlay muted playsInline /><canvas ref={canvasRef} className="hidden" /></div>
                <DialogFooter>
                    <Button variant="secondary" onClick={() => setIsScanVisible(false)} disabled={isScanning}>Cancel</Button>
                    <Button onClick={handleCaptureAndScan} disabled={!hasCameraPermission || isScanning}>{isScanning ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Scanning...</> : <><Camera className="mr-2 h-4 w-4" />Capture & Scan</>}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        
        <Dialog open={isSheetViewVisible} onOpenChange={setIsSheetViewVisible}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader><DialogTitle>Scanned Payment Slip</DialogTitle><DialogDescription>Review the scanned slip. Use the slider to zoom.</DialogDescription></DialogHeader>
                <div className="p-4 border rounded-md w-full h-96 overflow-auto bg-muted">
                    <img src={capturedImageUri || ''} alt="Scanned Slip" className="transition-transform duration-200 origin-top-left" style={{ transform: `scale(${zoomLevel[0]})` }} />
                </div>
                <DialogFooter className="sm:justify-start">
                    <div className="flex items-center gap-4 w-full"><Label>Zoom</Label><Slider defaultValue={[1]} value={zoomLevel} onValueChange={setZoomLevel} min={0.5} max={3} step={0.1} /></div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        </>
    );
}

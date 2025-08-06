

'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, UserPlus, AlertCircle, CheckCircle, Camera, Upload, Eye, Printer, FileBadge, Calendar as CalendarIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { addUser, type UserState } from '@/app/admin/dashboard/actions';
import { scanId, type ScanIdOutput } from '@/ai/flows/id-scanner';
import { Textarea } from '../ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Slider } from '@/components/ui/slider';
import { PasswordInput } from '../ui/password-input';
import type { PsiraReportPrice } from '@/app/admin/dashboard/psira-prices/actions';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';


function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Adding Student...
        </>
      ) : (
        <>
          <UserPlus className="mr-2 h-4 w-4" />
          Add Student
        </>
      )}
    </Button>
  );
}

const initialState: UserState = {
  message: null,
  error: null,
};

function UserForm({ 
    onCancel, 
    initialData,
    onScanCameraClick,
    onScanFileClick,
    isScanning,
    isUploading,
    capturedImageUri,
    onViewIdClick,
    onSuccess,
    currentPsiraPrice,
}: { 
    onCancel: () => void, 
    initialData?: ScanIdOutput | null,
    onScanCameraClick: () => void,
    onScanFileClick: () => void,
    isScanning: boolean,
    isUploading: boolean,
    capturedImageUri: string | null,
    onViewIdClick: () => void,
    onSuccess: () => void,
    currentPsiraPrice: PsiraReportPrice | null;
}) {
  const [state, formAction] = useActionState(addUser, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const [createdAt, setCreatedAt] = useState<Date | undefined>(new Date());

  useEffect(() => {
    if (state.message && !state.error) {
      formRef.current?.reset();
      onSuccess();
    }
  }, [state.message, state.error, onSuccess]);

  const handlePopulateForm = () => {
    if (!initialData) return;
    
    const firstNameInput = document.getElementById('student-firstName') as HTMLInputElement | null;
    const surnameInput = document.getElementById('student-surname') as HTMLInputElement | null;
    const identityNumberInput = document.getElementById('student-identity-number') as HTMLInputElement | null;

    if (firstNameInput) firstNameInput.value = initialData.firstName;
    if (surnameInput) surnameInput.value = initialData.surname;
    if (identityNumberInput) identityNumberInput.value = initialData.identityNumber;
  };


  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
                <CardTitle>Add New Student</CardTitle>
                <CardDescription>Fill out the form or scan an ID to populate it automatically.</CardDescription>
            </div>
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button type="button" variant="outline" disabled={isScanning || isUploading}>
                        {isScanning || isUploading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Camera className="mr-2 h-4 w-4" />
                        )}
                        <span>{isScanning ? 'Scanning...' : isUploading ? 'Uploading...' : 'Scan ID'}</span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem onSelect={onScanCameraClick}>
                        <Camera className="mr-2 h-4 w-4" />
                        <span>Use Camera</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={onScanFileClick}>
                        <Upload className="mr-2 h-4 w-4" />
                        <span>Upload from Computer</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={onScanFileClick}>
                        <Printer className="mr-2 h-4 w-4" />
                        <span>Upload from Scanner/Printer</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent>
        <form ref={formRef} action={formAction} className="space-y-6">
            {state?.error && (
                <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{state.error}</AlertDescription>
                </Alert>
            )}
            {state?.message && (
                <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
                <CheckCircle className="h-4 w-4" />
                <AlertTitle>Success</AlertTitle>
                <AlertDescription>{state.message}</AlertDescription>
                </Alert>
            )}
            
            {initialData && (
                <Alert variant="default" className="bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-200 [&>svg]:text-blue-600">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Information Scanned</AlertTitle>
                    <AlertDescription>
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-2">
                            <div className="space-y-1">
                                <p>The following details were extracted. Click the button to populate the form.</p>
                                <ul className="list-disc pl-5 mt-2">
                                    <li><strong>First Name(s):</strong> {initialData.firstName}</li>
                                    <li><strong>Surname:</strong> {initialData.surname}</li>
                                    <li><strong>Identity Number:</strong> {initialData.identityNumber}</li>
                                </ul>
                            </div>
                            <Button type="button" onClick={handlePopulateForm} className="mt-2 sm:mt-0">Populate Form</Button>
                        </div>
                    </AlertDescription>
                </Alert>
            )}
            
            {currentPsiraPrice && (
                <Alert>
                    <FileBadge className="h-4 w-4" />
                    <AlertTitle>PSIRA Course Report Fee</AlertTitle>
                    <AlertDescription>
                        Please note: A mandatory fee of R{currentPsiraPrice.price.toFixed(2)} will be added for each course enrollment.
                    </AlertDescription>
                </Alert>
            )}

            <input type="hidden" name="role" value="student" />
            <input type="hidden" name="idPhotoDataUri" value={capturedImageUri || ''} />
             <input type="hidden" name="createdAt" value={createdAt ? format(createdAt, 'yyyy-MM-dd') : ''} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <Label htmlFor="student-firstName">First Name(s)</Label>
                <Input id="student-firstName" name="firstName" placeholder="John" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="student-surname">Surname</Label>
                <Input id="student-surname" name="surname" placeholder="Doe" required />
            </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="student-email">Email Address</Label>
                <Input id="student-email" name="email" type="email" placeholder="student@example.com" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="student-address">Full Address</Label>
                <Textarea id="student-address" name="address" placeholder="123 Main St, Anytown, 12345" required />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="student-cellNumber">Cell Number</Label>
                    <Input id="student-cellNumber" name="cellNumber" type="tel" placeholder="e.g. 0821234567" required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="student-identity-number">Identity Number</Label>
                    <Input id="student-identity-number" name="identityNumber" placeholder="e.g., National ID" required />
                </div>
            </div>
             <div className="space-y-2">
                <Label htmlFor="student-psira-number">PSIRA Number (Optional)</Label>
                <Input id="student-psira-number" name="psiraNumber" placeholder="e.g., 1234567" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="student-password">Password</Label>
                    <PasswordInput id="student-password" name="password" placeholder="Required for new users" />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="createdAt">Date Created</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                        <Button
                            id="createdAt"
                            variant={"outline"}
                            className={cn(
                            "w-full justify-start text-left font-normal",
                            !createdAt && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {createdAt ? format(createdAt, "PPP") : <span>Pick a date</span>}
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                        <Calendar
                            mode="single"
                            selected={createdAt}
                            onSelect={setCreatedAt}
                            initialFocus
                        />
                        </PopoverContent>
                    </Popover>
                </div>
            </div>
             {capturedImageUri && (
                <div className="space-y-2">
                    <Label>Scanned ID</Label>
                    <div>
                        <Button type="button" variant="secondary" onClick={onViewIdClick}>
                            <Eye className="mr-2 h-4 w-4" />
                            View ID Copy
                        </Button>
                    </div>
                </div>
            )}
            <div className="flex items-center gap-4">
                <SubmitButton />
                <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
      </CardContent>
    </Card>
  )
}


interface StudentManagementProps {
    onStudentAdded: () => void;
    currentPsiraPrice: PsiraReportPrice | null;
}

export default function StudentManagement({ onStudentAdded, currentPsiraPrice }: StudentManagementProps) {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [isScanVisible, setIsScanVisible] = useState(false);
  const [isIdViewVisible, setIsIdViewVisible] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [scannedData, setScannedData] = useState<ScanIdOutput | null>(null);
  const [capturedImageUri, setCapturedImageUri] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [zoomLevel, setZoomLevel] = useState([1]);
  const [formKey, setFormKey] = useState(Date.now());
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    const getCameraPermission = async () => {
      if (!isScanVisible) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        setHasCameraPermission(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings to use this feature.',
        });
        setIsScanVisible(false);
      }
    };

    getCameraPermission();

    return () => {
        if (videoRef.current?.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
        }
    }
  }, [isScanVisible, toast]);

  const handleCaptureAndScan = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setIsScanning(true);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    context?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);

    const dataUri = canvas.toDataURL('image/png');
    setCapturedImageUri(dataUri);

    try {
      const result = await scanId({ photoDataUri: dataUri });
      setScannedData(result);
      setFormKey(Date.now());
      setIsFormVisible(true);
      setIsScanVisible(false);
      toast({
        title: 'Scan Successful',
        description: 'Information has been extracted. Please review and complete the form.',
      });
    } catch (e) {
      console.error('Error scanning ID:', e);
      toast({
        variant: 'destructive',
        title: 'Scan Failed',
        description: 'Could not extract information from the ID. Please try again or enter manually.',
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
        toast({
          variant: 'destructive',
          title: 'Invalid File Type',
          description: 'Please upload an image file.',
        });
        return;
    }

    setIsUploading(true);
    
    const reader = new FileReader();
    reader.onload = async (readEvent) => {
        const dataUri = readEvent.target?.result as string;
        if (!dataUri) {
            toast({
              variant: 'destructive',
              title: 'File Read Error',
              description: 'Could not read the selected file.',
            });
            setIsUploading(false);
            return;
        }
        
        setCapturedImageUri(dataUri);

        try {
          const result = await scanId({ photoDataUri: dataUri });
          setScannedData(result);
          setFormKey(Date.now());
          setIsFormVisible(true);
          toast({
            title: 'Scan Successful',
            description: 'Information has been extracted. Please review and complete the form.',
          });
        } catch (e) {
          console.error('Error scanning ID from file:', e);
          toast({
            variant: 'destructive',
            title: 'Scan Failed',
            description: 'Could not extract information from the ID. Please try again or enter manually.',
          });
        } finally {
          setIsUploading(false);
        }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFormSuccess = () => {
      setScannedData(null);
      setCapturedImageUri(null);
      onStudentAdded();
  };

  if (!isFormVisible) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setIsFormVisible(true)}>
                <UserPlus className="mr-2 h-4 w-4" />
                Add New Student
            </Button>
        </div>
    );
  }

  return (
    <>
        <UserForm 
            key={formKey}
            onCancel={() => { setIsFormVisible(false); setScannedData(null); setCapturedImageUri(null); }} 
            initialData={scannedData}
            onScanCameraClick={() => setIsScanVisible(true)}
            onScanFileClick={() => fileInputRef.current?.click()}
            isScanning={isScanning}
            isUploading={isUploading}
            capturedImageUri={capturedImageUri}
            onViewIdClick={() => setIsIdViewVisible(true)}
            onSuccess={handleFormSuccess}
            currentPsiraPrice={currentPsiraPrice}
        />
         <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileScan}
            className="hidden"
            accept="image/*"
        />
        <Dialog open={isScanVisible} onOpenChange={setIsScanVisible}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Scan Student ID</DialogTitle>
                    <DialogDescription>
                        Position the ID card within the frame and capture the image.
                    </DialogDescription>
                </DialogHeader>
                <div className="relative">
                    <video ref={videoRef} className="w-full aspect-video rounded-md bg-muted" autoPlay muted playsInline />
                    <canvas ref={canvasRef} className="hidden" />
                    {hasCameraPermission === false && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-md">
                            <p className="text-white">Camera access denied.</p>
                        </div>
                    )}
                </div>
                <DialogFooter>
                    <Button variant="secondary" onClick={() => setIsScanVisible(false)} disabled={isScanning}>Cancel</Button>
                    <Button onClick={handleCaptureAndScan} disabled={!hasCameraPermission || isScanning}>
                        {isScanning ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Scanning...
                            </>
                        ) : (
                             <>
                                <Camera className="mr-2 h-4 w-4" />
                                Capture & Scan
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        <Dialog open={isIdViewVisible} onOpenChange={setIsIdViewVisible}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Scanned ID Copy</DialogTitle>
                    <DialogDescription>
                        Review the scanned ID. Use the slider to zoom in and out.
                    </DialogDescription>
                </DialogHeader>
                <div className="p-4 border rounded-md w-full h-96 overflow-auto bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={capturedImageUri || ''}
                        alt="Scanned ID"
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

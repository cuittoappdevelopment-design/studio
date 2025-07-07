'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, UserPlus, AlertCircle, CheckCircle, Camera } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { addUser, type UserState } from '@/app/admin/dashboard/actions';
import { scanId, type ScanIdOutput } from '@/ai/flows/id-scanner';
import { Textarea } from '../ui/textarea';
import { useToast } from '@/hooks/use-toast';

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
    onScanClick 
}: { 
    onCancel: () => void, 
    initialData?: ScanIdOutput | null,
    onScanClick: () => void 
}) {
  const [state, formAction] = useActionState(addUser, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.message) {
      formRef.current?.reset();
    }
  }, [state.message]);


  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
                <CardTitle>Add New Student</CardTitle>
                <CardDescription>Fill out the form or scan an ID to populate it automatically.</CardDescription>
            </div>
            <Button type="button" variant="outline" onClick={onScanClick}>
                <Camera className="mr-2 h-4 w-4" />
                Scan ID
            </Button>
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
            <input type="hidden" name="role" value="student" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <Label htmlFor="student-firstName">First Name(s)</Label>
                <Input id="student-firstName" name="firstName" defaultValue={initialData?.firstName || ''} placeholder="John" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="student-surname">Surname</Label>
                <Input id="student-surname" name="surname" defaultValue={initialData?.surname || ''} placeholder="Doe" required />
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
                <Input id="student-identity-number" name="identityNumber" defaultValue={initialData?.identityNumber || ''} placeholder="e.g., National ID" required />
            </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="student-password">Password</Label>
                <Input id="student-password" name="password" type="password" placeholder="Required for new users" />
            </div>
            <div className="flex items-center gap-4">
                <SubmitButton />
                <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>
            </div>
        </form>
      </CardContent>
    </Card>
  )
}

export default function StudentManagement() {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [isScanVisible, setIsScanVisible] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [scannedData, setScannedData] = useState<ScanIdOutput | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [formKey, setFormKey] = useState(Date.now());
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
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

    try {
      const result = await scanId({ photoDataUri: dataUri });
      setScannedData(result);
      setFormKey(Date.now());
      setIsFormVisible(true);
      setIsScanVisible(false);
      toast({
        title: 'Scan Successful',
        description: 'Please review the populated information.',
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


  if (!isFormVisible) {
    return (
      <Button onClick={() => setIsFormVisible(true)}>
        <UserPlus className="mr-2 h-4 w-4" />
        Add New Student
      </Button>
    );
  }

  return (
    <>
        <UserForm 
            key={formKey}
            onCancel={() => { setIsFormVisible(false); setScannedData(null); }} 
            initialData={scannedData}
            onScanClick={() => setIsScanVisible(true)}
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
    </>
  );
}

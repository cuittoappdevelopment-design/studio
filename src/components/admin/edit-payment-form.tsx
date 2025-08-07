

'use client';

import { useActionState, useState, useRef, useEffect } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, AlertCircle, CheckCircle, Calendar as CalendarIcon, Camera, Upload, Printer, Eye } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { updatePayment, type Payment, type PaymentActionState } from '@/app/admin/dashboard/finance/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Textarea } from '../ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Slider } from '../ui/slider';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save Changes
        </>
      )}
    </Button>
  );
}

const initialState: PaymentActionState = {
  message: null,
  error: null,
};

type EditPaymentFormProps = {
    payment: Payment;
}

export default function EditPaymentForm({ payment }: EditPaymentFormProps) {
    const updatePaymentAction = updatePayment.bind(null, payment.id);
    const [state, formAction] = useActionState(updatePaymentAction, initialState);
    
    const [paymentDate, setPaymentDate] = useState<Date | undefined>(parseISO(payment.paymentDate));
    const { toast } = useToast();
    
    // Scanner State
    const [isSheetViewVisible, setIsSheetViewVisible] = useState(false);
    const [capturedImageUri, setCapturedImageUri] = useState<string | null>(payment.paymentSlipDataUri || null);
    const [zoomLevel, setZoomLevel] = useState([1]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);


    const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        const reader = new FileReader();
        reader.onload = async (readEvent) => {
            const dataUri = readEvent.target?.result as string;
            setCapturedImageUri(dataUri);
            setIsUploading(false);
            toast({ title: 'Slip Updated', description: 'The new payment slip image is ready to be saved.' });
        };
        reader.readAsDataURL(file);
    };


    return (
        <>
        <Card>
            <form action={formAction}>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                        <div>
                            <CardTitle>Edit Payment</CardTitle>
                            <CardDescription>Update details for payment #{payment.paymentNumber} from {payment.studentName}.</CardDescription>
                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button type="button" variant="outline" disabled={isUploading}>
                                    {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Camera className="mr-2 h-4 w-4" />}
                                    <span>{isUploading ? 'Uploading...' : 'Upload New Slip'}</span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}><Upload className="mr-2 h-4 w-4" /><span>Upload from Computer</span></DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}><Printer className="mr-2 h-4 w-4" /><span>Upload from Scanner/Printer</span></DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    {state?.error && (<Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>)}
                    {state?.message && (<Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600"><CheckCircle className="h-4 w-4" /><AlertTitle>Success</AlertTitle><AlertDescription>{state.message}</AlertDescription></Alert>)}
                    {payment.allocated && (<Alert><AlertCircle className="h-4 w-4" /><AlertTitle>Note: Allocated Payment</AlertTitle><AlertDescription>Changing the amount will automatically adjust the course allocations for this payment. Other details can be safely edited without affecting allocations.</AlertDescription></Alert>)}
                    
                    <input type="hidden" name="paymentSlipDataUri" value={capturedImageUri || ''} />
                    <div className="space-y-2">
                        <Label>Student</Label>
                        <Input value={`${payment.studentName} (${payment.studentNumber})`} disabled />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div className="space-y-2">
                           <Label htmlFor="amount">Amount</Label>
                           <Input id="amount" name="amount" type="number" defaultValue={payment.amount} required step="0.01" />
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
                        <Select name="paymentMethod" required defaultValue={payment.paymentMethod}>
                            <SelectTrigger id="paymentMethod"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="Cash">Cash</SelectItem><SelectItem value="Card">Card</SelectItem><SelectItem value="Bank Transfer">Bank Transfer</SelectItem><SelectItem value="Deposito">Deposito</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent>
                        </Select>
                        {state.errors?.paymentMethod && <p className="text-sm font-medium text-destructive">{state.errors.paymentMethod[0]}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Textarea id="notes" name="notes" defaultValue={payment.notes} placeholder="e.g., Invoice #1234, Course Fee" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div className="space-y-2">
                           <Label htmlFor="bankReference">Bank Reference</Label>
                           <Input id="bankReference" name="bankReference" defaultValue={payment.bankReference} required />
                           {state.errors?.bankReference && <p className="text-sm font-medium text-destructive">{state.errors.bankReference[0]}</p>}
                       </div>
                       <div className="space-y-2">
                           <Label htmlFor="companyReference">Company Reference</Label>
                           <Input id="companyReference" name="companyReference" defaultValue={payment.companyReference} required />
                           {state.errors?.companyReference && <p className="text-sm font-medium text-destructive">{state.errors.companyReference[0]}</p>}
                       </div>
                    </div>

                     {capturedImageUri && (
                        <div className="space-y-2">
                            <Label>Payment Slip</Label>
                            <div>
                                <Button type="button" variant="secondary" onClick={() => setIsSheetViewVisible(true)}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Slip
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
                <CardFooter><SubmitButton /></CardFooter>
            </form>
        </Card>

        <input type="file" ref={fileInputRef} onChange={handleFileScan} className="hidden" accept="image/*" />

        <Dialog open={isSheetViewVisible} onOpenChange={setIsSheetViewVisible}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader><DialogTitle>Payment Slip</DialogTitle><DialogDescription>Review the payment slip. Use the slider to zoom.</DialogDescription></DialogHeader>
                <div className="p-4 border rounded-md w-full h-96 overflow-auto bg-muted">
                    <img src={capturedImageUri || ''} alt="Payment Slip" className="transition-transform duration-200 origin-top-left" style={{ transform: `scale(${zoomLevel[0]})` }} />
                </div>
                <DialogFooter className="sm:justify-start">
                    <div className="flex items-center gap-4 w-full"><Label>Zoom</Label><Slider defaultValue={[1]} value={zoomLevel} onValueChange={setZoomLevel} min={0.5} max={3} step={0.1} /></div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        </>
    );
}

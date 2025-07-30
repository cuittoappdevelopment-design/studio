
'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, PlusCircle, AlertCircle, CheckCircle, Camera, Upload, Printer, Eye } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { addSampleDocument, type DocumentActionState } from '@/app/admin/dashboard/reports/sample-documents/actions';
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
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Document
        </>
      )}
    </Button>
  );
}

const initialState: DocumentActionState = {
  message: null,
  error: null,
  errors: {},
};

export default function AddDocumentForm({ onDocumentAdded }: { onDocumentAdded: () => void }) {
  const [state, formAction] = useActionState(addSampleDocument, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    if (state.message && !state.error) {
      formRef.current?.reset();
      setFileName('');
      onDocumentAdded();
    }
  }, [state, onDocumentAdded]);
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFileName(e.target.files[0].name);
    } else {
      setFileName('');
    }
  };

  return (
    <Card>
      <form action={formAction} ref={formRef}>
        <CardHeader>
          <CardTitle>Upload New Document</CardTitle>
          <CardDescription>Select a file (e.g., an image or PDF scan) and give it a name.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {state?.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          {state?.message && !state.error && (
            <Alert variant="default" className="bg-green-50 border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200 [&>svg]:text-green-600">
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="name">Document Name</Label>
            <Input id="name" name="name" placeholder="e.g., PSIRA Certificate Example" required />
            {state?.errors?.name && <p className="text-sm font-medium text-destructive">{state.errors.name[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="file">File</Label>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="flex-grow justify-start text-left font-normal">
                {fileName ? (
                  <span className="truncate">{fileName}</span>
                ) : (
                  <span className="text-muted-foreground">Select a file...</span>
                )}
              </Button>
              <Input id="file" name="file" type="file" required className="hidden" ref={fileInputRef} onChange={handleFileChange} />
            </div>
             {state?.errors?.file && <p className="text-sm font-medium text-destructive">{state.errors.file[0]}</p>}
          </div>
        </CardContent>
        <CardFooter>
          <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  );
}

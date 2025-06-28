'use client';

import { useFormState } from 'react-dom';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { analyzeAndGeneratePath } from '@/app/dashboard/actions';
import AnalyzerForm from '@/components/dashboard/analyzer-form';
import AnalyzerResults from '@/components/dashboard/analyzer-results';

const initialState = {
  data: null,
  error: null,
};

export default function SkillAnalyzer() {
  const [state, formAction] = useFormState(analyzeAndGeneratePath, initialState);
  const { toast } = useToast();

  useEffect(() => {
    if (state.error) {
      toast({
        variant: 'destructive',
        title: 'Analysis Failed',
        description: state.error,
      });
    }
  }, [state, toast]);

  return (
    <div className="space-y-8">
      <AnalyzerForm formAction={formAction} />
      <AnalyzerResults result={state.data} />
    </div>
  );
}

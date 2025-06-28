'use client';

import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Sparkles } from 'lucide-react';

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto bg-accent text-accent-foreground hover:bg-accent/90">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Analyzing...
        </>
      ) : (
        <>
          <Sparkles className="mr-2 h-4 w-4" />
          Analyze Skills
        </>
      )}
    </Button>
  );
}

type AnalyzerFormProps = {
  formAction: (payload: FormData) => void;
};

export default function AnalyzerForm({ formAction }: AnalyzerFormProps) {
  return (
    <Card>
      <form action={formAction}>
        <CardHeader>
          <CardTitle>Your Profile & Goals</CardTitle>
          <CardDescription>
            Help our AI understand your starting point and where you want to go.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="userSkills">Your Current Skills</Label>
            <Textarea
              id="userSkills"
              name="userSkills"
              placeholder="e.g., React, Node.js, Project Management, Figma"
              required
              rows={3}
            />
            <p className="text-sm text-muted-foreground">
              Enter your skills, separated by commas.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="desiredRole">Desired Role</Label>
              <Input
                id="desiredRole"
                name="desiredRole"
                placeholder="e.g., Senior Frontend Developer"
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="jobDescription">Target Job Description</Label>
            <Textarea
              id="jobDescription"
              name="jobDescription"
              placeholder="Paste a job description for a role you're interested in."
              required
              rows={8}
            />
          </div>
        </CardContent>
        <CardFooter>
          <SubmitButton />
        </CardFooter>
      </form>
    </Card>
  );
}

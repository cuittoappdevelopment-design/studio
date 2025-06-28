'use client';

import { useFormStatus } from 'react-dom';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { CheckCircle2, BookOpen, ExternalLink, Lightbulb } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

type LearningPath = {
  step: string;
  description: string;
  resources: string[];
};

type AnalysisResult = {
  missingSkills: string;
  learningPath: LearningPath[];
};

function LoadingSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-1/2" />
            </CardHeader>
            <CardContent className="space-y-6">
                <div>
                    <Skeleton className="h-6 w-1/4 mb-2" />
                    <div className="flex flex-wrap gap-2">
                        <Skeleton className="h-6 w-24 rounded-full" />
                        <Skeleton className="h-6 w-32 rounded-full" />
                        <Skeleton className="h-6 w-28 rounded-full" />
                    </div>
                </div>
                <div>
                    <Skeleton className="h-6 w-1/3 mb-4" />
                    <div className="space-y-2">
                       <Skeleton className="h-12 w-full" />
                       <Skeleton className="h-12 w-full" />
                       <Skeleton className="h-12 w-full" />
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

export default function AnalyzerResults({ result }: { result: AnalysisResult | null }) {
  const { pending } = useFormStatus();

  if (pending) {
    return <LoadingSkeleton />;
  }

  if (!result) {
    return null;
  }

  const missingSkillsList = result.missingSkills.split(',').map(skill => skill.trim());

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Your Analysis Results</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h3 className="font-semibold flex items-center mb-2">
            <Lightbulb className="h-5 w-5 mr-2 text-primary" />
            Skill Gaps Identified
          </h3>
          {result.learningPath.length === 0 ? (
            <div className="flex items-center gap-2 text-green-600">
                <CheckCircle2 className="h-5 w-5" />
                <p className="font-medium">{result.missingSkills}</p>
            </div>
          ) : (
             <div className="flex flex-wrap gap-2">
                {missingSkillsList.map((skill, index) => (
                    <Badge key={index} variant="secondary" className="text-base px-3 py-1">
                    {skill}
                    </Badge>
                ))}
             </div>
          )}
        </div>

        {result.learningPath.length > 0 && (
          <div>
            <h3 className="font-semibold flex items-center mb-2">
              <BookOpen className="h-5 w-5 mr-2 text-primary" />
              Your Personalized Learning Path
            </h3>
            <Accordion type="single" collapsible className="w-full">
              {result.learningPath.map((item, index) => (
                <AccordionItem value={`item-${index}`} key={index}>
                  <AccordionTrigger className="text-left hover:no-underline">
                    <span className="font-medium">Step {index + 1}: {item.step}</span>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    <p>{item.description}</p>
                    {item.resources.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-2">Suggested Resources:</h4>
                        <ul className="space-y-1 list-disc pl-5">
                          {item.resources.map((resource, rIndex) => (
                            <li key={rIndex}>
                                <a 
                                    href={resource.startsWith('http') ? resource : `https://www.google.com/search?q=${encodeURIComponent(resource)}`} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="text-primary hover:underline inline-flex items-center"
                                >
                                    {resource}
                                    <ExternalLink className="h-3 w-3 ml-1.5"/>
                                </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

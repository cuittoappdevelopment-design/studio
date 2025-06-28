'use server';

import { z } from 'zod';
import { skillGapAnalysis } from '@/ai/flows/skill-gap-analysis';
import { generateLearningPath } from '@/ai/flows/learning-path-generation';
import { redirect } from 'next/navigation';

const formSchema = z.object({
  userSkills: z.string().min(1, 'Please enter at least one skill.'),
  desiredRole: z.string().min(1, 'Please enter your desired role.'),
  jobDescription: z.string().min(1, 'Please provide a job description.'),
});

type AnalysisResult = {
  missingSkills: string[];
  learningPath: Array<{
    step: string;
    description: string;
    resources: string[];
  }>;
};

export async function analyzeAndGeneratePath(
  currentState: any,
  formData: FormData
): Promise<{ data: AnalysisResult | null, error: string | null }> {
  try {
    const validatedFields = formSchema.safeParse({
      userSkills: formData.get('userSkills'),
      desiredRole: formData.get('desiredRole'),
      jobDescription: formData.get('jobDescription'),
    });

    if (!validatedFields.success) {
      return {
        data: null,
        error: "Invalid form data. Please check your inputs.",
      };
    }
    
    const { userSkills, desiredRole, jobDescription } = validatedFields.data;

    const skillGapResult = await skillGapAnalysis({
      userSkills,
      desiredRole,
      jobDescription,
    });

    if (!skillGapResult || !skillGapResult.missingSkills) {
      throw new Error('Skill gap analysis failed to return missing skills.');
    }

    const userSkillsArray = userSkills.split(',').map(skill => skill.trim()).filter(Boolean);
    const missingSkillsArray = skillGapResult.missingSkills;

    if (missingSkillsArray.length === 0) {
        return {
            data: {
                missingSkills: [],
                learningPath: [],
            },
            error: null,
        }
    }

    const learningPathResult = await generateLearningPath({
      jobTitle: desiredRole,
      userSkills: userSkillsArray,
      skillGaps: missingSkillsArray,
    });
    
    if (!learningPathResult || !learningPathResult.learningPath) {
        throw new Error('Learning path generation failed.');
    }

    return {
      data: {
        missingSkills: missingSkillsArray,
        learningPath: learningPathResult.learningPath,
      },
      error: null
    };

  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return { data: null, error: `An unexpected error occurred: ${errorMessage}` };
  }
}

export async function logout() {
  // In a real app, you'd invalidate the user's session.
  redirect('/');
}

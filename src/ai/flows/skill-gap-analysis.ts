'use server';

/**
 * @fileOverview Skill gap analysis flow to identify missing skills for a desired role.
 *
 * - skillGapAnalysis - A function that performs skill gap analysis.
 * - SkillGapAnalysisInput - The input type for the skillGapAnalysis function.
 * - SkillGapAnalysisOutput - The return type for the skillGapAnalysis function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SkillGapAnalysisInputSchema = z.object({
  userSkills: z
    .string()
    .describe('A list of skills the user currently possesses.'),
  desiredRole: z
    .string()
    .describe('The desired job role for which skills are being analyzed.'),
  jobDescription: z
    .string()
    .describe('The job description for the desired role.'),
});
export type SkillGapAnalysisInput = z.infer<typeof SkillGapAnalysisInputSchema>;

const SkillGapAnalysisOutputSchema = z.object({
  missingSkills: z
    .array(z.string())
    .describe('A list of skills the user is missing to fulfill the desired role.'),
});
export type SkillGapAnalysisOutput = z.infer<typeof SkillGapAnalysisOutputSchema>;

export async function skillGapAnalysis(input: SkillGapAnalysisInput): Promise<SkillGapAnalysisOutput> {
  return skillGapAnalysisFlow(input);
}

const prompt = ai.definePrompt({
  name: 'skillGapAnalysisPrompt',
  input: {schema: SkillGapAnalysisInputSchema},
  output: {schema: SkillGapAnalysisOutputSchema},
  prompt: `You are a career advisor who specializes in skill gap analysis.

You will analyze the user's current skills and compare them to the skills required for their desired role, based on the job description.

You will then identify the missing skills that the user needs to acquire in order to successfully transition into the desired role.

User's Current Skills: {{{userSkills}}}
Desired Role: {{{desiredRole}}}
Job Description: {{{jobDescription}}}

Please identify the skills the user is missing and return them as an array of strings in the 'missingSkills' field.`,
});

const skillGapAnalysisFlow = ai.defineFlow(
  {
    name: 'skillGapAnalysisFlow',
    inputSchema: SkillGapAnalysisInputSchema,
    outputSchema: SkillGapAnalysisOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

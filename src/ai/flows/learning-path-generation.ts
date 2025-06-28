'use server';

/**
 * @fileOverview AI agent that generates a personalized learning path based on skill gap analysis.
 *
 * - generateLearningPath - A function that generates a learning path.
 * - LearningPathInput - The input type for the generateLearningPath function.
 * - LearningPathOutput - The return type for the generateLearningPath function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const LearningPathInputSchema = z.object({
  jobTitle: z.string().describe('The desired job title.'),
  userSkills: z.array(z.string()).describe('A list of the user\'s current skills.'),
  skillGaps: z.array(z.string()).describe('A list of skills the user is missing for the desired job.'),
});
export type LearningPathInput = z.infer<typeof LearningPathInputSchema>;

const LearningPathOutputSchema = z.object({
  learningPath: z.array(
    z.object({
      step: z.string().describe('A step in the learning path.'),
      description: z.string().describe('A description of the step.'),
      resources: z.array(z.string()).describe('A list of resources for the step.'),
    })
  ).describe('A personalized learning path to acquire the missing skills.'),
});
export type LearningPathOutput = z.infer<typeof LearningPathOutputSchema>;

export async function generateLearningPath(input: LearningPathInput): Promise<LearningPathOutput> {
  return learningPathFlow(input);
}

const prompt = ai.definePrompt({
  name: 'learningPathPrompt',
  input: {schema: LearningPathInputSchema},
  output: {schema: LearningPathOutputSchema},
  prompt: `You are a career coach who specializes in creating personalized learning paths.

  Based on the desired job title, the user's current skills, and the skill gaps, create a learning path that will help the user acquire the missing skills.

  Job Title: {{{jobTitle}}}
Current Skills: {{#each userSkills}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
Skill Gaps: {{#each skillGaps}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}

  The learning path should be a list of steps, each with a description and a list of resources.

  Please provide a learning path with specific steps the user can take to learn the necessary skills and reach their career goals.
  `,
});

const learningPathFlow = ai.defineFlow(
  {
    name: 'learningPathFlow',
    inputSchema: LearningPathInputSchema,
    outputSchema: LearningPathOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

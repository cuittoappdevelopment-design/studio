
'use server';
/**
 * @fileOverview An AI flow to enhance module descriptions with more detail.
 *
 * - enhanceModule - A function that enriches a module description.
 * - EnhanceModuleInput - The input type for the enhanceModule function.
 * - EnhanceModuleOutput - The return type for the enhanceModule function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EnhanceModuleInputSchema = z.object({
  moduleDescription: z.string().describe("The original, brief description of the training module."),
});
export type EnhanceModuleInput = z.infer<typeof EnhanceModuleInputSchema>;

const EnhanceModuleOutputSchema = z.object({
  enhancedDescription: z.string().describe("A more detailed and engaging description of the module content, written in a professional but accessible tone for prospective students."),
  learningObjectives: z.array(z.string()).describe("A list of 3-5 key learning objectives for the module. Each objective should start with 'Understand...', 'Learn to...', or 'Be able to...'."),
  realWorldApplications: z.array(z.string()).describe("A list of 2-3 real-world applications or scenarios where the skills from this module would be used."),
});
export type EnhanceModuleOutput = z.infer<typeof EnhanceModuleOutputSchema>;

export async function enhanceModule(input: EnhanceModuleInput): Promise<EnhanceModuleOutput> {
  return moduleEnhancerFlow(input);
}

const prompt = ai.definePrompt({
  name: 'moduleEnhancerPrompt',
  model: 'googleai/gemini-1.5-flash-latest',
  input: {schema: EnhanceModuleInputSchema},
  output: {schema: EnhanceModuleOutputSchema},
  prompt: `You are an expert curriculum developer for a security training academy. Your task is to take a brief module title and expand it into a more detailed and engaging summary for prospective students.

The module is: "{{{moduleDescription}}}"

Based on this title, please generate the following:
1.  An enhanced, detailed description of the module's content.
2.  A list of 3-5 key learning objectives.
3.  A list of 2-3 real-world applications for the skills taught in this module.

Present the output in the required JSON format.
`,
});

const moduleEnhancerFlow = ai.defineFlow(
  {
    name: 'moduleEnhancerFlow',
    inputSchema: EnhanceModuleInputSchema,
    outputSchema: EnhanceModuleOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

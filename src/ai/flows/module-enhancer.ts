'use server';
/**
 * @fileOverview An AI flow to enhance module descriptions with more detail.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

const EnhanceModuleInputSchema = z.object({
  moduleDescription: z.string().describe("The original, brief description of the training module."),
});
export type EnhanceModuleInput = z.infer<typeof EnhanceModuleInputSchema>;

const EnhanceModuleOutputSchema = z.object({
  enhancedDescription: z.string().describe("A more detailed and engaging description of the module content."),
  learningObjectives: z.array(z.string()).describe("A list of 3-5 key learning objectives."),
  realWorldApplications: z.array(z.string()).describe("A list of 2-3 real-world applications."),
});
export type EnhanceModuleOutput = z.infer<typeof EnhanceModuleOutputSchema>;

export async function enhanceModule(input: EnhanceModuleInput): Promise<EnhanceModuleOutput> {
  return moduleEnhancerFlow(input);
}

const prompt = ai.definePrompt({
  name: 'moduleEnhancerPrompt',
  model: googleAI.model('gemini-2.5-flash'),
  input: {schema: EnhanceModuleInputSchema},
  output: {schema: EnhanceModuleOutputSchema},
  prompt: `You are an expert curriculum developer for a security training academy.

The module is: "{{{moduleDescription}}}"

Based on this title, please generate:
1. An enhanced, detailed description.
2. A list of 3-5 key learning objectives.
3. A list of 2-3 real-world applications.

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

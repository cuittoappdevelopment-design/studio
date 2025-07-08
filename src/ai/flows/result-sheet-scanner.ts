'use server';
/**
 * @fileOverview An AI flow to extract module results from a result sheet image.
 *
 * - scanResultSheet - A function that handles the result sheet scanning process.
 * - ScanResultSheetInput - The input type for the scanResultSheet function.
 * - ScanResultSheetOutput - The return type for the scanResultSheet function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ScanResultSheetInputSchema = z.object({
  imageDataUri: z
    .string()
    .describe(
      "An image of a student's result sheet, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  expectedStudentName: z.string().describe("The name of the student we expect to find on the sheet."),
  expectedStudentNumber: z.string().optional().describe("The student number we expect to find on the sheet."),
  courseModules: z.array(z.object({
      id: z.string(),
      name: z.string()
  })).describe("A list of module names expected for this course.")
});
export type ScanResultSheetInput = z.infer<typeof ScanResultSheetInputSchema>;

const ScanResultSheetOutputSchema = z.object({
  extractedStudentName: z.string().describe("The full name of the student as found on the sheet."),
  extractedStudentNumber: z.string().describe("The student number as found on the sheet."),
  isMatch: z.boolean().describe("Whether the extracted student details are a close match to the expected ones."),
  results: z.array(z.object({
      moduleId: z.string().describe("The ID of the matched module from the input list."),
      moduleName: z.string().describe("The name of the module as found on the sheet."),
      finalMark: z.number().optional().describe("The final mark for the module."),
      practicalMark: z.number().optional().describe("The practical mark for the module.")
  })).describe("An array of extracted module results.")
});
export type ScanResultSheetOutput = z.infer<typeof ScanResultSheetOutputSchema>;

export async function scanResultSheet(input: ScanResultSheetInput): Promise<ScanResultSheetOutput> {
  return resultSheetScannerFlow(input);
}

const prompt = ai.definePrompt({
  name: 'resultSheetScannerPrompt',
  input: {schema: ScanResultSheetInputSchema},
  output: {schema: ScanResultSheetOutputSchema},
  prompt: `You are an expert data entry clerk specializing in reading academic result sheets.

Analyze the provided image and perform the following tasks:

1.  **Extract Student Details**: Find and extract the student's full name and student number from the document.
2.  **Verify Student**: Compare the extracted name and number to the provided expected details:
    -   Expected Name: {{{expectedStudentName}}}
    -   Expected Student Number: {{{expectedStudentNumber}}}
    -   Set the 'isMatch' output field to true if the extracted details are a close match to the expected ones. A partial name match is acceptable. If no student number is on the sheet, a name match is sufficient.
3.  **Extract Module Results**: Identify the modules and their marks. For each module you find on the sheet, do the following:
    -   Find the corresponding module from this list of expected modules:
        {{#each courseModules}}
        - {{this.name}} (ID: {{this.id}})
        {{/each}}
    -   Match the module on the sheet to the closest name in the list above. Use fuzzy matching if necessary.
    -   Extract the "Final Mark" and/or "Practical Mark" for that module. If a mark is not present, omit the field. Marks must be between 0 and 100.
    -   In the output, use the ID of the module from the provided list.

Return the extracted information in the required JSON format.

Image of result sheet: {{media url=imageDataUri}}`,
});

const resultSheetScannerFlow = ai.defineFlow(
  {
    name: 'resultSheetScannerFlow',
    inputSchema: ScanResultSheetInputSchema,
    outputSchema: ScanResultSheetOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

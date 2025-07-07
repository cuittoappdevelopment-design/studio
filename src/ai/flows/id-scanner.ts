'use server';
/**
 * @fileOverview An AI flow to extract details from an ID document image.
 *
 * - scanId - A function that handles the ID scanning process.
 * - ScanIdInput - The input type for the scanId function.
 * - ScanIdOutput - The return type for the scanId function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ScanIdInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "An image of an ID card, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ScanIdInput = z.infer<typeof ScanIdInputSchema>;

const ScanIdOutputSchema = z.object({
  firstName: z.string().describe("The person's first name or names."),
  surname: z.string().describe("The person's last name or surname."),
  identityNumber: z.string().describe("The person's identity number."),
});
export type ScanIdOutput = z.infer<typeof ScanIdOutputSchema>;

export async function scanId(input: ScanIdInput): Promise<ScanIdOutput> {
  return idScannerFlow(input);
}

const prompt = ai.definePrompt({
  name: 'idScannerPrompt',
  input: {schema: ScanIdInputSchema},
  output: {schema: ScanIdOutputSchema},
  prompt: `You are an expert at reading identification documents from various countries.
  
  Analyze the provided image of an ID card and extract the following information:
  - First Name(s)
  - Surname (Last Name)
  - Identity Number
  
  Please return the extracted information in the required JSON format. If a field is not present on the card, return an empty string for that field.

Image of ID card: {{media url=photoDataUri}}`,
});

const idScannerFlow = ai.defineFlow(
  {
    name: 'idScannerFlow',
    inputSchema: ScanIdInputSchema,
    outputSchema: ScanIdOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

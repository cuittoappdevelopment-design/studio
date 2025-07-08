'use server';
/**
 * @fileOverview An AI flow to extract details from a payment slip image.
 *
 * - scanPaymentSlip - A function that handles the payment slip scanning process.
 * - ScanPaymentSlipInput - The input type for the scanPaymentSlip function.
 * - ScanPaymentSlipOutput - The return type for the scanPaymentSlip function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ScanPaymentSlipInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "An image of a payment slip or proof of payment, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ScanPaymentSlipInput = z.infer<typeof ScanPaymentSlipInputSchema>;

const ScanPaymentSlipOutputSchema = z.object({
  studentName: z.string().optional().describe("The student's full name as it appears on the slip."),
  studentNumber: z.string().optional().describe("The student's number as it appears on the slip."),
  amount: z.number().describe("The total amount paid."),
  paymentDate: z.string().describe("The date of the payment in YYYY-MM-DD format."),
  bankReference: z.string().optional().describe("The bank or payment reference number."),
  companyReference: z.string().optional().describe("The reference used for the company, often the student number or name."),
});
export type ScanPaymentSlipOutput = z.infer<typeof ScanPaymentSlipOutputSchema>;

export async function scanPaymentSlip(input: ScanPaymentSlipInput): Promise<ScanPaymentSlipOutput> {
  return paymentSlipScannerFlow(input);
}

const prompt = ai.definePrompt({
  name: 'paymentSlipScannerPrompt',
  input: {schema: ScanPaymentSlipInputSchema},
  output: {schema: ScanPaymentSlipOutputSchema},
  prompt: `You are an expert at reading financial documents like payment slips and proofs of payment.
  
  Analyze the provided image and extract the following information. Be as accurate as possible.
  - Student's Full Name
  - Student Number
  - Payment Amount (as a number, no currency symbols)
  - Payment Date (formatted as YYYY-MM-DD)
  - Bank Reference number
  - Company Reference number (this is often the student's name or number used as a reference)
  
  Please return the extracted information in the required JSON format. If a field is not present, omit it or return an empty string.

Image of payment slip: {{media url=photoDataUri}}`,
});

const paymentSlipScannerFlow = ai.defineFlow(
  {
    name: 'paymentSlipScannerFlow',
    inputSchema: ScanPaymentSlipInputSchema,
    outputSchema: ScanPaymentSlipOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

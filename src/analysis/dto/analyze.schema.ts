import { z } from 'zod';

export const analyzeSchema = z.strictObject({
  code_snippet: z.string().trim().min(1).max(100_000),
  comments: z.array(z.string().trim().min(1).max(5_000)).min(1).max(500),
});
export type AnalyzeDto = z.infer<typeof analyzeSchema>;

export const analysisIdSchema = z.uuid();

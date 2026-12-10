import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  RULES_FILE: z.string().min(1).default('config/classification-rules.yaml'),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().min(0).default(1000),
});

export type Env = z.infer<typeof envSchema>;

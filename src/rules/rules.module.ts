import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../common/config/env.schema.js';
import { CLASSIFICATION_RULES, loadRules } from './rules.loader.js';

/** Loads the YAML rules once at boot; an invalid file stops the app. */
@Global()
@Module({
  providers: [
    {
      provide: CLASSIFICATION_RULES,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        loadRules(config.get('RULES_FILE', { infer: true })),
    },
  ],
  exports: [CLASSIFICATION_RULES],
})
export class RulesModule {}

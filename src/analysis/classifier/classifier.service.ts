import { Inject, Injectable } from '@nestjs/common';
import {
  CLASSIFICATION_RULES,
  type CompiledRule,
} from '../../rules/rules.loader.js';
import type {
  AnalysisResult,
  Category,
  ClassifiedComment,
} from '../analysis.types.js';

/** Pure keyword/regex classifier: no I/O, deterministic. */
@Injectable()
export class ClassifierService {
  constructor(
    @Inject(CLASSIFICATION_RULES) private readonly rules: CompiledRule[],
  ) {}

  classify(comments: string[]): ClassifiedComment[] {
    return comments.map((comment, index) => {
      const scores = { reliability: 0, security: 0 };
      const matchedRules: string[] = [];
      for (const rule of this.rules) {
        if (rule.matchers.some((re) => re.test(comment))) {
          scores[rule.category] += rule.weight;
          matchedRules.push(rule.id);
        }
      }
      return { index, comment, category: pickCategory(scores), matchedRules };
    });
  }

  group(classified: ClassifiedComment[]): AnalysisResult {
    const result: AnalysisResult = {
      summary: { reliability: 0, security: 0, other: 0 },
      reliability: [],
      security: [],
      other: [],
    };
    for (const c of classified) {
      result.summary[c.category]++;
      result[c.category].push({
        index: c.index,
        comment: c.comment,
        matched_rules: c.matchedRules,
      });
    }
    return result;
  }
}

/** Highest score wins; security wins ties (higher risk); no score → other. */
function pickCategory(scores: {
  reliability: number;
  security: number;
}): Category {
  if (scores.reliability === 0 && scores.security === 0) return 'other';
  return scores.security >= scores.reliability ? 'security' : 'reliability';
}

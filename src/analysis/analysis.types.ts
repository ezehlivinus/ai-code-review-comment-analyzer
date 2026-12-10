export const CATEGORIES = ['reliability', 'security', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface ClassifiedComment {
  /** Position of the comment in the submitted `comments` array. */
  index: number;
  comment: string;
  category: Category;
  /** Ids of the rules that matched; empty for `other`. */
  matchedRules: string[];
}

export interface GroupedComment {
  index: number;
  comment: string;
  matched_rules: string[];
}

/** The grouped result returned by the API and stored in `analyses.result`. */
export interface AnalysisResult {
  summary: Record<Category, number>;
  reliability: GroupedComment[];
  security: GroupedComment[];
  other: GroupedComment[];
}

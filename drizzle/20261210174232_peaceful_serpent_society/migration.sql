CREATE TYPE "comment_category" AS ENUM('reliability', 'security', 'other');--> statement-breakpoint
CREATE TABLE "analyses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"code_snippet" text NOT NULL,
	"comments" jsonb NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analysis_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"analysis_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"text" text NOT NULL,
	"category" "comment_category" NOT NULL,
	"matched_rules" jsonb DEFAULT '[]' NOT NULL
);
--> statement-breakpoint
CREATE INDEX "analysis_comments_analysis_category_idx" ON "analysis_comments" ("analysis_id","category");--> statement-breakpoint
CREATE UNIQUE INDEX "analysis_comments_analysis_position_uq" ON "analysis_comments" ("analysis_id","position");--> statement-breakpoint
ALTER TABLE "analysis_comments" ADD CONSTRAINT "analysis_comments_analysis_id_analyses_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analyses"("id") ON DELETE CASCADE;
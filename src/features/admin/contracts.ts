import { z } from "zod";
import { languageIds } from "@/config/languages";
import { policies } from "@/features/contests/scoring";
import { slugSchema } from "@/lib/validation";

const markdown = z.string().trim().min(1).max(20_000);
const snippets = z.partialRecord(z.enum(languageIds), z.string().max(32_768));
const caseInput = z.string().max(65_536).refine((value) => new TextEncoder().encode(value).length <= 65_536, "Case data must fit within 64 KiB.");

export const problemAdminInput = z.object({
  id: z.uuid().optional(), expectedRevision: z.number().int().min(1).optional(),
  slug: slugSchema, title: z.string().trim().min(3).max(150), difficulty: z.enum(["EASY","MEDIUM","HARD"]),
  state: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]), topics: z.array(slugSchema).max(12),
  companies: z.array(z.string().trim().min(1).max(80)).max(15),
  statement: markdown, inputFormat: markdown, outputFormat: markdown, constraints: markdown,
  hints: z.array(z.string().trim().min(1).max(3000)).max(12),
  starterCode: snippets.default({}), reference: snippets.default({}),
  limitMs: z.number().int().min(100).max(8000), memoryMb: z.number().int().min(64).max(512),
  cases: z.array(z.object({ input: caseInput, expected: caseInput, public: z.boolean() })).max(24),
}).superRefine((value, context) => {
  if (value.id && !value.expectedRevision) context.addIssue({ code: "custom", path: ["expectedRevision"], message: "Reload the problem before editing." });
  if (value.state === "PUBLISHED" && (!value.cases.some((test) => test.public) || !value.cases.some((test) => !test.public))) {
    context.addIssue({ code: "custom", path: ["cases"], message: "Publish with at least one public and one hidden case." });
  }
});

export const contestAdminInput = z.object({
  id: z.uuid().optional(), slug: slugSchema, title: z.string().trim().min(3).max(150), description: markdown,
  startsAt: z.iso.datetime({ offset: true }), endsAt: z.iso.datetime({ offset: true }),
  policy: z.enum(policies), penaltyMinutes: z.number().int().min(0).max(120), rated: z.boolean(), published: z.boolean(),
  problems: z.array(z.object({ slug: slugSchema, points: z.number().int().min(1).max(10_000) })).max(26),
}).superRefine((value, context) => {
  if (Date.parse(value.endsAt) <= Date.parse(value.startsAt)) context.addIssue({ code: "custom", path: ["endsAt"], message: "End time must be after start." });
  if (value.published && !value.problems.length) context.addIssue({ code: "custom", path: ["problems"], message: "Published contests need problems." });
  if (new Set(value.problems.map((problem) => problem.slug)).size !== value.problems.length) context.addIssue({ code: "custom", path: ["problems"], message: "Each problem can appear once." });
});

export const editorialAdminInput = z.object({ slug: slugSchema, body: markdown, solutions: snippets, published: z.boolean() });
export const moderateInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("user"), id: z.uuid(), hidden: z.boolean() }),
  z.object({ kind: z.literal("discussion"), id: z.uuid(), hidden: z.boolean() }),
  z.object({ kind: z.literal("comment"), id: z.uuid(), hidden: z.boolean() }),
  z.object({ kind: z.literal("report"), id: z.uuid(), state: z.enum(["RESOLVED", "DISMISSED", "OPEN"]) }),
]);

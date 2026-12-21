import { z } from "zod";
import { languageIds } from "@/config/languages";
import { slugSchema } from "@/lib/validation";

export const verdicts = ["QUEUED", "COMPILING", "RUNNING", "ACCEPTED", "WRONG_ANSWER", "TIME_LIMIT_EXCEEDED", "MEMORY_LIMIT_EXCEEDED", "RUNTIME_ERROR", "COMPILATION_ERROR", "INTERNAL_ERROR"] as const;
export type Verdict = typeof verdicts[number];
export const finalVerdict = (value: Verdict) => value !== "QUEUED" && value !== "COMPILING" && value !== "RUNNING";
export const canTransition = (from: Verdict, to: Verdict) =>
  !finalVerdict(from) && (to === "INTERNAL_ERROR" ||
    (from === "QUEUED" && (to === "COMPILING" || to === "RUNNING")) ||
    (from === "COMPILING" && (to === "RUNNING" || to === "COMPILATION_ERROR")) ||
    (from === "RUNNING" && finalVerdict(to)));

export const sourceSchema = z.string().max(64 * 1024).refine((source) => source.trim().length > 0 && new TextEncoder().encode(source).byteLength <= 64 * 1024, "Source must contain code and fit within 64 KiB.");
export const stdinSchema = z.string().max(64 * 1024).refine((input) => new TextEncoder().encode(input).byteLength <= 64 * 1024, "Input exceeds 64 KiB.");
export const submissionInput = z.object({
  problemSlug: slugSchema,
  contestSlug: slugSchema.optional(),
  language: z.enum(languageIds),
  source: sourceSchema,
  stdin: stdinSchema.optional(),
  mode: z.enum(["RUN", "SUBMIT"]),
  requestKey: z.uuid().optional(),
}).refine((value) => value.mode === "RUN" || value.stdin === undefined, { path: ["stdin"], message: "Custom input is available for runs only." });

const maxGoExecutableBytes = 8 * 1024 * 1024;
const maxEncodedExecutable = Math.ceil(maxGoExecutableBytes / 3) * 4;
const goExecutable = z.string().min(4).max(maxEncodedExecutable).refine((value) => value.length % 4 === 0);
export const maxExecutionMessageBytes = maxEncodedExecutable + 800_000;

export const executionInput = z.object({
  source: sourceSchema, input: stdinSchema, language: z.enum(languageIds),
  limitMs: z.number().int().min(100).max(8000),
  memoryMb: z.number().int().min(64).max(512),
  compileOnly: z.boolean().default(false),
  goExecutable: goExecutable.optional(),
}).refine((value) => !value.goExecutable || (value.language === "go" && !value.compileOnly), {
  path: ["goExecutable"], message: "A precompiled Go executable is only allowed for a Go run.",
});

export const executionResult = z.object({
  verdict: z.enum(["ACCEPTED", "TIME_LIMIT_EXCEEDED", "MEMORY_LIMIT_EXCEEDED", "RUNTIME_ERROR", "COMPILATION_ERROR", "INTERNAL_ERROR"]),
  output: z.string().max(64 * 1024),
  diagnostic: z.string().max(16 * 1024),
  timeMs: z.number().int().nonnegative().nullable(),
  memoryKb: z.number().int().nonnegative().nullable(),
  goExecutable: goExecutable.optional(),
});

export type ExecutionResult = z.infer<typeof executionResult>;

export function matchesOutput(actual: string, expected: string) {
  const normalize = (value: string) => value.trim().split(/\s+/).join(" ");
  return normalize(actual) === normalize(expected);
}

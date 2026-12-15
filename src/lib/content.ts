import { z } from "zod";
export const faqSchema = z.object({
  id: z.string().uuid().optional(), question_ar: z.string().max(300), question_en: z.string().max(300),
  answer_ar: z.string().max(3000), answer_en: z.string().max(3000),
  sort_order: z.number().int(), is_published: z.boolean(),
}).refine(d => !!(d.question_ar.trim() || d.question_en.trim()), "A question is required");
export const policySchema = z.object({ slug: z.enum(["terms", "privacy"]), body_ar: z.string().max(20000), body_en: z.string().max(20000) });
export type FaqInput = z.infer<typeof faqSchema>;
export type PolicyInput = z.infer<typeof policySchema>;
export type TextBlock = { type: "paragraph" | "heading" | "list"; lines: string[] };
export function parsePlainText(text: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (!line.trim()) { blocks.push({ type: "paragraph", lines: [] }); continue; }
    const type = line.startsWith("## ") ? "heading" : line.startsWith("- ") ? "list" : "paragraph";
    const value = type === "heading" ? line.slice(3) : type === "list" ? line.slice(2) : line;
    const last = blocks[blocks.length - 1];
    if (last && last.type === type && type !== "heading") last.lines.push(value);
    else blocks.push({ type, lines: [value] });
  }
  return blocks.filter(b => b.lines.length);
}
export function localizedContent(value: string | null | undefined, fallback: string): string {
  return value?.trim() ? value : fallback;
}

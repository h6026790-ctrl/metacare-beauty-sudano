import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { faqSchema, policySchema } from "@/lib/content";
import { z } from "zod";

export const publicContent = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const client = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const [faq, policies] = await Promise.all([
    client.from("faq_items").select("id,question_ar,question_en,answer_ar,answer_en,sort_order,updated_at").eq("is_published", true).order("sort_order").order("id"),
    client.from("policy_pages").select("slug,body_ar,body_en,updated_at").in("slug", ["terms", "privacy"]),
  ]);
  if (faq.error) throw new Error("Unable to load FAQ");
  if (policies.error) throw new Error("Unable to load policies");
  return { faq: faq.data ?? [], policies: policies.data ?? [] };
});
async function assertAdmin(context: any) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !data) throw new Error("Forbidden");
}
async function audit(context: any, action: string, entity_type: string, entity_id: string, label: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("audit_logs").insert({ actor_id: context.userId, action, entity_type, entity_id, metadata: { label } });
  if (error) throw error;
}
export const adminContent = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await assertAdmin(context);
  const [faq, policies] = await Promise.all([
    context.supabase.from("faq_items").select("*").order("sort_order").order("id"),
    context.supabase.from("policy_pages").select("*").in("slug", ["terms", "privacy"]),
  ]);
  if (faq.error) throw faq.error;
  if (policies.error) throw policies.error;
  return { faq: faq.data ?? [], policies: policies.data ?? [] };
});
export const adminSaveFaq = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d: unknown) => faqSchema.parse(d)).handler(async ({ context, data }) => {
  await assertAdmin(context);
  const result = data.id ? await context.supabase.from("faq_items").update(data).eq("id", data.id).select("id").single() : await context.supabase.from("faq_items").insert(data).select("id").single();
  if (result.error) throw result.error;
  await audit(context, "admin.faq_saved", "faq_item", result.data.id, data.question_ar || data.question_en);
  return result.data;
});
export const adminFaqAction = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d: unknown) => z.object({ id: z.string().uuid(), action: z.enum(["delete", "up", "down"]) }).parse(d)).handler(async ({ context, data }) => {
  await assertAdmin(context);
  const item = await context.supabase.from("faq_items").select("question_ar,question_en").eq("id", data.id).single();
  if (item.error) throw item.error;
  const result = data.action === "delete" ? await context.supabase.from("faq_items").delete().eq("id", data.id) : await context.supabase.rpc("move_faq_item", { _id: data.id, _direction: data.action === "up" ? -1 : 1 });
  if (result.error) throw result.error;
  await audit(context, "admin.faq_saved", "faq_item", data.id, `${data.action}: ${item.data.question_ar || item.data.question_en}`);
  return { ok: true };
});
export const adminSavePolicy = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d: unknown) => policySchema.parse(d)).handler(async ({ context, data }) => {
  await assertAdmin(context);
  const { error } = await context.supabase.from("policy_pages").upsert({ ...data, updated_by: context.userId });
  if (error) throw error;
  await audit(context, "admin.policy_saved", "policy_page", data.slug, data.slug === "terms" ? "الشروط والأحكام / Terms & Conditions" : "سياسة الخصوصية / Privacy Policy");
  return { ok: true };
});

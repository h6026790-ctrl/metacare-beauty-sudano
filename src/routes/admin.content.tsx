import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useI18n } from "@/i18n/I18nProvider";
import { adminContent, adminSaveFaq, adminFaqAction, adminSavePolicy } from "@/lib/api/content.functions";
import type { FaqInput, PolicyInput } from "@/lib/content";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PlainText } from "@/components/PlainText";

export const Route = createFileRoute("/admin/content")({
  head: () => ({ meta: [{ title: "المحتوى — إدارة ميتاكير" }, { name: "description", content: "إدارة الأسئلة الشائعة والشروط والخصوصية" }, { name: "robots", content: "noindex" }] }),
  component: AdminContent,
});
const button = "rounded-full border border-border px-4 py-2 text-sm hover:bg-muted disabled:opacity-50";
function AdminContent() {
  const { lang } = useI18n(); const ar = lang === "ar";
  const qc = useQueryClient();
  const read = useServerFn(adminContent), saveFaq = useServerFn(adminSaveFaq), act = useServerFn(adminFaqAction), savePolicy = useServerFn(adminSavePolicy);
  const query = useQuery({ queryKey: ["admin-content"], queryFn: () => read() });
  const [edit, setEdit] = useState<FaqInput | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-content"] }); qc.invalidateQueries({ queryKey: ["public-content"] }); };
  const success = () => { refresh(); toast.success(ar ? "تم الحفظ" : "Saved"); };
  const error = (e: Error) => toast.error(e.message);
  const save = useMutation({ mutationFn: saveFaq, onSuccess: () => { success(); setEdit(null); }, onError: error });
  const action = useMutation({ mutationFn: act, onSuccess: success, onError: error });
  const policy = useMutation({ mutationFn: savePolicy, onSuccess: success, onError: error });
  const busy = save.isPending || action.isPending;
  if (query.isPending) return <p>…</p>;
  if (query.isError) return <p role="alert">{query.error.message}<button className={button} onClick={() => query.refetch()}>{ar ? "إعادة المحاولة" : "Retry"}</button></p>;
  const rows = query.data.faq;
  return <div className="space-y-8 p-4 md:p-8">
    <h1 className="font-display text-3xl">{ar ? "المحتوى" : "Content"}</h1>
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <h2 className="font-display text-xl">{ar ? "الأسئلة الشائعة" : "FAQ"}</h2>
      <button className={button} disabled={busy} onClick={() => setEdit({ question_ar: "", question_en: "", answer_ar: "", answer_en: "", sort_order: Math.max(0, ...rows.map(r => r.sort_order)) + 1, is_published: true })}>{ar ? "إضافة سؤال" : "Add question"}</button>
      <ul className="space-y-3">{rows.map((r, i) => <li key={r.id} className="rounded-xl border border-border p-3">
        <p className="mb-2 font-medium">{ar ? r.question_ar : r.question_en}</p>
        <div className="flex flex-wrap gap-2">
          <button className={button} disabled={busy} onClick={() => setEdit(r)}>{ar ? "تعديل" : "Edit"}</button>
          <button className={button} disabled={busy || i === 0} aria-label={`${ar ? "تحريك لأعلى" : "Move up"}: ${ar ? r.question_ar : r.question_en}`} onClick={() => action.mutate({ data: { id: r.id, action: "up" } })}>↑</button>
          <button className={button} disabled={busy || i === rows.length - 1} aria-label={`${ar ? "تحريك لأسفل" : "Move down"}: ${ar ? r.question_ar : r.question_en}`} onClick={() => action.mutate({ data: { id: r.id, action: "down" } })}>↓</button>
          <button className={button} disabled={busy} onClick={() => save.mutate({ data: { ...r, is_published: !r.is_published } })}>{r.is_published ? (ar ? "إخفاء" : "Hide") : (ar ? "نشر" : "Publish")}</button>
          <button className={button} disabled={busy} onClick={() => { if (window.confirm(ar ? "حذف السؤال؟" : "Delete this question?")) action.mutate({ data: { id: r.id, action: "delete" } }); }}>{ar ? "حذف" : "Delete"}</button>
        </div>
      </li>)}</ul>
      {edit && <form className="space-y-3" onSubmit={e => { e.preventDefault(); save.mutate({ data: edit }); }}>
        <label className="block">{ar ? "السؤال بالعربية" : "Question (Arabic)"}<Input maxLength={300} value={edit.question_ar} onChange={e => setEdit({ ...edit, question_ar: e.target.value })} /></label>
        <label className="block">{ar ? "السؤال بالإنجليزية" : "Question (English)"}<Input dir="ltr" maxLength={300} value={edit.question_en} onChange={e => setEdit({ ...edit, question_en: e.target.value })} /></label>
        <label className="block">{ar ? "الإجابة بالعربية" : "Answer (Arabic)"}<Textarea rows={5} maxLength={3000} value={edit.answer_ar} onChange={e => setEdit({ ...edit, answer_ar: e.target.value })} /></label>
        <label className="block">{ar ? "الإجابة بالإنجليزية" : "Answer (English)"}<Textarea dir="ltr" rows={5} maxLength={3000} value={edit.answer_en} onChange={e => setEdit({ ...edit, answer_en: e.target.value })} /></label>
        <label className="flex gap-2"><input type="checkbox" checked={edit.is_published} onChange={e => setEdit({ ...edit, is_published: e.target.checked })} />{ar ? "منشور" : "Published"}</label>
        <button disabled={busy} className={button} type="submit">{ar ? "حفظ السؤال" : "Save question"}</button> <button type="button" className={button} onClick={() => setEdit(null)}>{ar ? "إلغاء" : "Cancel"}</button>
        <div className="grid gap-4 md:grid-cols-2"><PlainText text={edit.answer_ar} /><div dir="ltr"><PlainText text={edit.answer_en} /></div></div>
      </form>}
    </section>
    {(["terms", "privacy"] as const).map(slug => { const row = query.data.policies.find(p => p.slug === slug); return <PolicyEditor key={`${slug}:${row?.updated_at ?? "new"}`} ar={ar} initial={{ slug, body_ar: row?.body_ar ?? "", body_en: row?.body_en ?? "" }} busy={policy.isPending} onSave={data => policy.mutate({ data })} />; })}
  </div>;
}
function PolicyEditor({ ar, initial, busy, onSave }: { ar: boolean; initial: PolicyInput; busy: boolean; onSave: (data: PolicyInput) => void }) {
  const [value, setValue] = useState(initial);
  const name = initial.slug === "terms" ? (ar ? "الشروط والأحكام" : "Terms & Conditions") : (ar ? "سياسة الخصوصية" : "Privacy Policy");
  return <section className="space-y-4 rounded-2xl border border-border bg-card p-5"><h2 className="font-display text-xl">{name}</h2>
    <p className="text-sm text-muted-foreground">{ar ? "نص عادي: سطر فارغ لفقرة جديدة، ## لعنوان فرعي، و- لقائمة. لا يتم تفسير HTML." : "Plain text: blank lines for paragraphs, ## for subheadings, - for bullets. HTML is not interpreted."}</p>
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); onSave(value); }}>
      <div className="grid gap-4 md:grid-cols-2"><label>{ar ? "النص بالعربية" : "Arabic text"}<Textarea maxLength={20000} rows={10} value={value.body_ar} onChange={e => setValue({ ...value, body_ar: e.target.value })} /></label><label>{ar ? "النص بالإنجليزية" : "English text"}<Textarea dir="ltr" maxLength={20000} rows={10} value={value.body_en} onChange={e => setValue({ ...value, body_en: e.target.value })} /></label></div>
      <button className={button} type="submit" disabled={busy}>{ar ? "حفظ" : "Save"} — {name}</button>
    </form>
    <h3 className="font-medium">{ar ? "معاينة مباشرة" : "Live preview"}</h3><div className="grid gap-4 md:grid-cols-2"><div dir="rtl"><PlainText text={value.body_ar} /></div><div dir="ltr"><PlainText text={value.body_en} /></div></div>
  </section>;
}

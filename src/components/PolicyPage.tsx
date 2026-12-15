import { useSuspenseQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { useI18n } from "@/i18n/I18nProvider";
import { contentQuery } from "@/lib/content-query";
import { localizedContent } from "@/lib/content";
import { PlainText } from "@/components/PlainText";
export function PolicyPage({ slug }: { slug: "terms" | "privacy" }) {
  const { t, lang } = useI18n();
  const { data } = useSuspenseQuery(contentQuery());
  const page = data.policies.find(p => p.slug === slug);
  const title = t.policies[slug === "terms" ? "termsTitle" : "privacyTitle"];
  const fallback = t.policies[slug === "terms" ? "termsIntro" : "privacyIntro"];
  return <AppShell><section className="mx-auto max-w-3xl px-4 py-12 md:py-16">
    <h1 className="font-display text-3xl text-foreground md:text-5xl">{title}</h1>
    {page?.updated_at && <p className="mt-3 text-sm text-muted-foreground">{t.policies.lastUpdated}: <time dateTime={page.updated_at}>{new Date(page.updated_at).toISOString().slice(0, 10)}</time></p>}
    <div className="mt-8 text-muted-foreground"><PlainText text={localizedContent(lang === "ar" ? page?.body_ar : page?.body_en, fallback)} /></div>
  </section></AppShell>;
}

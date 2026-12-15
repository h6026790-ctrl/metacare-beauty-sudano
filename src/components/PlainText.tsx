import { parsePlainText } from "@/lib/content";
export function PlainText({ text }: { text: string }) {
  return <div className="space-y-3 break-words">{parsePlainText(text).map((b, i) =>
    b.type === "heading" ? <h2 key={i} className="font-display text-xl text-foreground">{b.lines[0]}</h2> :
    b.type === "list" ? <ul key={i} className="list-disc space-y-1 ps-6">{b.lines.map((s, j) => <li key={j}>{s}</li>)}</ul> :
    <p key={i} className="whitespace-pre-line leading-relaxed">{b.lines.join("\n")}</p>
  )}</div>;
}

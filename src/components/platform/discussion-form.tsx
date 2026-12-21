"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Flag, Heart, MessageSquare, Reply } from "lucide-react";
import { useToast } from "@/components/layout/providers";
import { api } from "@/lib/client-api";
import { Button } from "@/components/ui/button";

export function ThreadForm({ slug }: { slug: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setPending(true);
    try {
      await api(`/problems/${slug}/discussions`, { method: "POST", body: JSON.stringify({ title: fields.get("title"), body: fields.get("body") }) });
      form.reset();
      toast("Discussion published");
      router.refresh();
    } catch (error) { toast(error instanceof Error ? error.message : "Could not post discussion", true); }
    finally { setPending(false); }
  }
  return <form className="stack" onSubmit={publish}><label>Title<input name="title" required minLength={4} maxLength={140}/></label><label>Body (Markdown)<textarea name="body" required minLength={4} maxLength={12000} rows={4}/></label><div><Button size="small" disabled={pending}>{pending ? "Publishing…" : "Publish discussion"}</Button></div></form>;
}

export function ThreadAction({ id, liked, saved, likes, parentId }: { id: string; liked?: boolean; saved?: boolean; likes?: number; parentId?: string }) {
  const [form, setForm] = useState<"comment" | "report" | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function send(payload: Record<string, unknown>) {
    setPending(true);
    try {
      await api(`/discussions/${id}/actions`, { method: "POST", body: JSON.stringify(payload) });
      if (payload.action === "report") toast("Report submitted");
      setForm(null);
      router.refresh();
    } catch (error) { toast(error instanceof Error ? error.message : "Could not update discussion", true); }
    finally { setPending(false); }
  }

  return <div className="stack">
    <div className="row">
      {parentId ? <Button variant="ghost" size="small" disabled={pending} onClick={() => setForm(form ? null : "comment")}><Reply size={14}/> Reply</Button> : <>
        <Button variant="ghost" size="small" disabled={pending} aria-pressed={liked} onClick={() => void send({ action: "like", active: !liked })}><Heart size={14} fill={liked ? "currentColor" : "none"}/> {likes}</Button>
        <Button variant="ghost" size="small" disabled={pending} aria-pressed={saved} onClick={() => void send({ action: "bookmark", active: !saved })}><Bookmark size={14} fill={saved ? "currentColor" : "none"}/> Save</Button>
        <Button variant="ghost" size="small" disabled={pending} onClick={() => setForm(form === "comment" ? null : "comment")}><MessageSquare size={14}/> Comment</Button>
        <Button variant="ghost" size="small" disabled={pending} onClick={() => setForm(form === "report" ? null : "report")}><Flag size={14}/> Report</Button>
      </>}
    </div>
    {form && <form className="stack" onSubmit={(event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      void send(form === "report" ? { action: form, reason: fields.get("text") } : { action: form, body: fields.get("text"), parentId });
    }}><label>{form === "report" ? "Reason for reporting" : "Comment (Markdown)"}<textarea name="text" rows={2} required maxLength={form === "report" ? 300 : 5000}/></label>
      <div><Button type="submit" disabled={pending} size="small">{form === "report" ? "Submit report" : "Post comment"}</Button></div>
    </form>}
  </div>;
}

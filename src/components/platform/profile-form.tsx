"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useToast } from "@/components/layout/providers";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client-api";

type Profile = { username: string; displayName: string; bio: string; website: string | null; github: string | null; visibility: boolean };
export function ProfileForm({ profile, onboarding = false }: { profile: Profile; onboarding?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const toast = useToast();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const fields = new FormData(event.currentTarget);
    try {
      await api("/users/me", { method: "PATCH", body: JSON.stringify({
        username: fields.get("username"), displayName: fields.get("displayName"), bio: fields.get("bio"),
        website: fields.get("website"), github: fields.get("github"), visibility: fields.has("visibility"),
      }) });
      toast("Profile updated");
      if (onboarding) router.replace("/dashboard");
      router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not save your profile"); }
    finally { setBusy(false); }
  }

  return <form className="card stack form-card" onSubmit={save}>
    <label>Username<input name="username" defaultValue={onboarding ? "" : profile.username} minLength={3} maxLength={32} pattern="[A-Za-z][A-Za-z0-9_]{2,31}" required autoComplete="username"/></label>
    <label>Display name<input name="displayName" defaultValue={profile.displayName} maxLength={80} required autoComplete="name"/></label>
    <label>Bio<textarea name="bio" defaultValue={profile.bio} maxLength={320} rows={3}/></label>
    <label>Website<input type="url" name="website" defaultValue={profile.website ?? ""}/></label>
    <label>GitHub profile<input type="url" name="github" defaultValue={profile.github ?? ""}/></label>
    <label className="row"><input type="checkbox" name="visibility" defaultChecked={profile.visibility}/> Make my profile public</label>
    {error && <p className="error-text" role="alert">{error}</p>}
    <div><Button type="submit" disabled={busy}>{busy ? "Saving…" : onboarding ? "Finish setup" : "Save profile"}</Button></div>
  </form>;
}

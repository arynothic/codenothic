"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useToast } from "@/components/layout/providers";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client-api";

type Profile = { username: string; displayName: string; bio: string; website: string | null; github: string | null; visibility: boolean };
type Fields = Omit<Profile, "website" | "github"> & { website: string; github: string };

export function ProfileForm({ profile, onboarding = false }: { profile: Profile; onboarding?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState("");
  const { register, handleSubmit, formState } = useForm<Fields>({
    defaultValues: { ...profile, username: onboarding ? "" : profile.username, website: profile.website ?? "", github: profile.github ?? "" },
  });

  const save = handleSubmit(async (fields: Fields) => {
    setError("");
    try {
      await api("/users/me", { method: "PATCH", body: JSON.stringify(fields) });
      toast("Profile updated");
      if (onboarding) router.replace("/dashboard");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save your profile");
    }
  });

  return <form className="card stack form-card" onSubmit={save}>
    <label>Username<input {...register("username", { required: true, pattern: /^[A-Za-z][A-Za-z0-9_]{2,31}$/ })} minLength={3} maxLength={32} pattern="[A-Za-z][A-Za-z0-9_]{2,31}" required autoComplete="username"/></label>
    <label>Display name<input {...register("displayName", { required: true, minLength: 2, maxLength: 80 })} minLength={2} maxLength={80} required autoComplete="name"/></label>
    <label>Bio<textarea {...register("bio", { maxLength: 320 })} maxLength={320} rows={3}/></label>
    <label>Website<input type="url" {...register("website")}/></label>
    <label>GitHub profile<input type="url" {...register("github")}/></label>
    <label className="row"><input type="checkbox" {...register("visibility")}/> Make my profile public</label>
    {error && <p className="error-text" role="alert">{error}</p>}
    <div><Button type="submit" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Saving…" : onboarding ? "Finish setup" : "Save profile"}</Button></div>
  </form>;
}

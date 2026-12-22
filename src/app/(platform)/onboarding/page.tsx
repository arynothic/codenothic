import { redirect } from "next/navigation";
import { pageUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/states";
import { ProfileForm } from "@/components/platform/profile-form";

export default async function OnboardingPage() {
  const user = await pageUser({ onboarding: true });
  if (user.profile?.onboardedAt) redirect("/dashboard");
  return <div className="profile-setup">
    <PageHeader title="Set up your profile" description="Choose the handle you’ll use in contests and discussions." />
    {user.profile && <ProfileForm profile={user.profile} onboarding/>}
  </div>;
}

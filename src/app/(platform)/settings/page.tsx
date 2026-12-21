import { pageUser } from "@/lib/auth";
import { ProfileForm } from "@/components/platform/profile-form";
import { PageHeader } from "@/components/ui/states";
export default async function SettingsPage() {
  const user = await pageUser();
  return <><PageHeader title="Settings" description="Manage your public profile." />{user.profile && <ProfileForm profile={user.profile}/>}</>;
}

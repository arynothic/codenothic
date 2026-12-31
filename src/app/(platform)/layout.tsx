import { Navigation } from "@/components/layout/navigation";
import { PlatformMain } from "@/components/layout/transitions";
import { Realtime } from "@/components/layout/realtime";
import { currentUser } from "@/lib/auth";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const viewer = user?.profile ? { handle: user.profile.username, admin: user.role === "ADMIN" } : null;
  return <Realtime enabled={Boolean(user)}>
    <Navigation viewer={viewer}/>
    <PlatformMain>{children}</PlatformMain>
  </Realtime>;
}

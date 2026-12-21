import { Navigation, Sidebar } from "@/components/layout/navigation";
import { currentUser } from "@/lib/auth";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const viewer = user?.profile ? { handle: user.profile.username, admin: user.role === "ADMIN" } : null;
  return <><Navigation viewer={viewer}/><div className="app-shell"><Sidebar viewer={viewer}/><main className="app-main">{children}</main></div></>;
}

import { InboxPanel } from "@/components/layout/inbox";
import { PageHeader } from "@/components/ui/states";
import { pageUser } from "@/lib/auth";

export default async function NotificationsPage() {
  await pageUser();
  return <><PageHeader title="Notifications"/><div className="card"><InboxPanel/></div></>;
}

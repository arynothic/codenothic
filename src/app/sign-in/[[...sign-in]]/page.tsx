import { AuthForm } from "@/components/layout/account";
import { Brand } from "@/components/layout/brand";

export default function SignInPage() {
  return <main className="auth-page"><Brand/><AuthForm configured={Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)} /></main>;
}

import { AuthForm } from "@/components/layout/account";
import { Brand } from "@/components/layout/brand";

export default function SignUpPage() {
  return <main className="auth-page"><Brand/><AuthForm signUp configured={Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)} /></main>;
}

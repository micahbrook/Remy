import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function WelcomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="app-shell flex flex-col items-center justify-center px-6 py-12">
      <div className="flex-1 flex flex-col items-center justify-center text-center max-w-sm">
        <h1 className="text-5xl font-bold text-primary mb-2">Remy</h1>
        <p className="text-3xl font-display italic text-primary mb-6">
          Ask Remy.
        </p>
        <p className="text-text-secondary text-lg mb-10 leading-relaxed">
          Your AI grocery assistant. Never run out of what you need.
        </p>
        <div className="text-[80px] mb-12" role="img" aria-label="carrot">
          🥕
        </div>
        <Link
          href="/signin"
          className="w-full bg-primary text-white text-lg font-semibold py-4 rounded-full text-center shadow-sm hover:bg-primary-light active:scale-[0.98] transition-all block"
        >
          Get started
        </Link>
        <Link
          href="/signin"
          className="mt-4 text-text-secondary hover:text-primary transition-colors text-sm"
        >
          I already have an account →
        </Link>
      </div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { clearPersistedQueryCache } from "@/components/query-provider";

export function SignOutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    clearPersistedQueryCache(queryClient);
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="w-full min-h-11 px-4 rounded-xl border border-border-subtle bg-canvas hover:bg-danger/10 hover:text-danger hover:border-danger/30 text-sm font-semibold text-ink inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
    >
      <LogOut className="w-4 h-4" />
      Sair da conta
    </button>
  );
}

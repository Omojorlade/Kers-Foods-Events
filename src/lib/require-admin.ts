
import "server-only";

import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "@/lib/supabase-auth-server";

export async function requireAdmin() {
  const supabase = await createSupabaseAuthServer();

  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    redirect("/admin/login");
  }

  const userId = data.claims.sub;

  const { data: admin, error: adminError } =
    await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

  if (adminError || !admin) {
    redirect("/admin/access-denied");
  }

  return {
    supabase,
    userId,
    email:
      typeof data.claims.email === "string"
        ? data.claims.email
        : "",
  };
}

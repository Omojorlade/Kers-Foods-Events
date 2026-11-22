
"use server";

import { redirect } from "next/navigation";
import { createSupabaseAuthServer } from "@/lib/supabase-auth-server";

export type LoginState = {
  error: string;
};

export async function adminLogin(
  _previousState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(
    formData.get("email") ?? ""
  ).trim();

  const password = String(
    formData.get("password") ?? ""
  );

  if (!email || !password) {
    return {
      error: "Enter your email and password.",
    };
  }

  const supabase = await createSupabaseAuthServer();

  const { data, error } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (error || !data.user) {
    return {
      error: "Invalid email or password.",
    };
  }

  const { data: admin, error: adminError } =
    await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle();

  if (adminError || !admin) {
    await supabase.auth.signOut();

    return {
      error: "This account is not authorised for KERS administration.",
    };
  }

  redirect("/admin");
}

export async function adminLogout() {
  const supabase = await createSupabaseAuthServer();

  await supabase.auth.signOut();

  redirect("/admin/login");
}

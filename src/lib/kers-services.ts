import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export type KersService = {
  id: string;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  sort_order: number;
};

export async function listKersServices(activeOnly = true): Promise<KersService[]> {
  const db = createSupabaseAdmin();
  let query = db.from("kers_services").select("id,name,slug,description,is_active,sort_order")
    .order("sort_order").order("name");
  if (activeOnly) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as KersService[];
}

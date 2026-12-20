"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// PK-20: opening a notification marks it read and shows its application.
export async function openNotification(form: FormData): Promise<void> {
  const id = Number(form.get("id"));
  const supabase = await createClient();
  const { data } = await supabase.from("notifications").update({ is_read: true }).eq("id", id).select("application_id").maybeSingle();
  revalidatePath("/owner", "layout");
  redirect(data?.application_id ? `/owner/applications/${data.application_id}` : "/owner/notifications");
}

export async function markAllRead(): Promise<void> {
  const supabase = await createClient();
  await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
  revalidatePath("/owner", "layout");
}

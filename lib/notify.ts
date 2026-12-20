import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { emailConfigured, sendEmail } from "./email";
import { siteUrl } from "./env";

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// PK-20: after an application's status changes, email the owner a copy of each
// new in-app notification. Never throws: a failed email must not undo or
// block the status change, and the in-app notification is already saved.
export async function emailNotifications(supabase: SupabaseClient, applicationId: string) {
  if (!emailConfigured()) return;
  try {
    const { data, error } = await supabase.rpc("claim_email_notifications", { app: applicationId });
    if (error || !data?.length) return;
    const link = `${siteUrl()}/owner/applications/${applicationId}`;
    for (const n of data as { email: string; full_name: string | null; message: string }[]) {
      const first = (n.full_name ?? "").split(" ")[0] || "there";
      await sendEmail({
        to: n.email,
        subject: `PermitKo: ${n.message.length > 70 ? `${n.message.slice(0, 67)}…` : n.message}`,
        text: `Hi ${first},\n\n${n.message}\n\nSee the details in PermitKo: ${link}\n\nCabuyao City BPLO`,
        html: `<p>Hi ${escape(first)},</p><p>${escape(n.message)}</p><p><a href="${escape(link)}">See the details in PermitKo</a></p><p style="color:#56625a">Cabuyao City BPLO</p>`,
      });
    }
  } catch (e) {
    console.error("Notification email failed:", e instanceof Error ? e.message : e);
  }
}

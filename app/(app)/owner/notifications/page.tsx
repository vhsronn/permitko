import type { Metadata } from "next";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { emailConfigured } from "@/lib/email";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";
import { markAllRead, openNotification } from "./actions";

export const metadata: Metadata = { title: "Notifications" };

// PK-20: every status change of the owner's applications, newest first.
async function NotificationsContent() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, message, is_read, sent_at, application_id")
    .order("sent_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(100);
  const rows = data ?? [];
  const unread = rows.filter((n) => !n.is_read).length;

  return (
    <>
      <PageHeading
        title="Notifications"
        subtitle={`${unread ? `${unread} unread.` : "You're all caught up."}${emailConfigured() ? " We also email you a copy of each one." : ""}`}
      >
        {unread ? (
          <form action={markAllRead}><Button type="submit" kind="secondary">Mark all as read</Button></form>
        ) : null}
      </PageHeading>
      {rows.length ? (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-[var(--radius-ui)] border border-line bg-surface">
          {rows.map((n) => (
            <li key={n.id} className={n.is_read ? "" : "bg-accent-soft/40"}>
              <form action={openNotification}>
                <input type="hidden" name="id" value={n.id} />
                <button type="submit" className="flex w-full items-start gap-3 px-5 py-4 text-left transition-colors duration-150 hover:bg-faint">
                  <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${n.is_read ? "bg-transparent" : "bg-accent"}`} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className={`text-[14px] ${n.is_read ? "" : "font-semibold"}`}>{n.message}</span>
                    <span className="text-[12px] text-ink-soft">{formatDateTime(n.sent_at)}{n.is_read ? "" : " · Unread"}</span>
                  </span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="font-display text-[19px] font-semibold">No notifications yet</p>
          <p className="mt-1 text-[14px] text-ink-soft">When your application&apos;s status changes, you&apos;ll see it here.</p>
        </div>
      )}
    </>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<PageLoading title="Notifications" />}>
      <NotificationsContent />
    </Suspense>
  );
}

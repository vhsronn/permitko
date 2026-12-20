"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FILE_TYPES, MAX_FILE_BYTES, storageName } from "@/lib/applications";
import { createClient } from "@/lib/supabase/client";
import { recordDocument } from "../actions";

// PK-12: uploads one file for one requirement straight to the private
// "documents" bucket, then records it. Replaces an earlier upload.
export function UploadControl({ applicationId, requirementId, ownerId, label, replace }: {
  applicationId: string; requirementId: string; ownerId: string; label: string; replace: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  async function onPick(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!FILE_TYPES.includes(file.type)) return setError("Upload a PDF, JPG or PNG file.");
    if (file.size > MAX_FILE_BYTES) return setError("The file is larger than 10 MB. Scan it at a lower resolution and try again.");
    setBusy(true);
    const path = `${ownerId}/${applicationId}/${requirementId}-${Date.now()}-${storageName(file.name)}`;
    const supabase = createClient();
    const { error: upError } = await supabase.storage.from("documents").upload(path, file, { contentType: file.type });
    if (upError) {
      setBusy(false);
      return setError("The upload failed. Check your connection and try again.");
    }
    const result = await recordDocument({ applicationId, requirementId, path, fileName: file.name, fileType: file.type });
    setBusy(false);
    if (result.error) return setError(result.error);
    startTransition(() => router.refresh());
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <input
        ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="sr-only"
        aria-label={`${replace ? "Replace" : "Upload"} ${label}`}
        onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ""; }}
      />
      <button
        type="button" disabled={busy} onClick={() => input.current?.click()}
        className={`inline-flex items-center justify-center rounded-[var(--radius-ui)] px-3.5 py-2 text-[13px] font-semibold transition-colors duration-150 disabled:opacity-60 ${replace ? "border border-line-control bg-surface text-ink hover:border-ink-soft" : "bg-accent text-on-accent hover:opacity-90"}`}
      >
        {busy ? "Uploading…" : replace ? "Replace" : "Upload"}
      </button>
      {error ? <p role="alert" className="max-w-[28ch] text-right text-[12px] text-bad">{error}</p> : null}
    </div>
  );
}

import type { ReactNode } from "react";
import { StatusChip } from "@/components/ui/status-chip";
import { LogoMark } from "@/components/logo";
import {
  DataTable, FakeButton, FakeCheck, FakeForm, FakeInput, FakeRadio, FakeSelect, FakeTextarea,
  KeyValues, Panel, Stats, Tag, Two, peso,
} from "./kit";
import { APPS, FEES, FEE_TOTAL, OFFICES, PERMITS } from "./sample";

export type Area = "owner" | "admin" | "office";
export type Screen = { title: string; subtitle: string; plannedFor: string; actions?: ReactNode; body: () => ReactNode };

const totalRow = (label: string, amount: number) => [
  <span key="l" className="font-semibold">{label}</span>, "", <span key="a" className="tabular whitespace-nowrap font-display text-[19px] font-semibold">{peso(amount)}</span>,
];

// ---------- Business owner ----------

const owner: Record<string, Screen> = {
  payments: {
    title: "Fees and payment",
    subtitle: "What you need to pay before your permit is released.",
    plannedFor: "Sprint 4 (PK-21, PK-22, PK-23)",
    actions: <FakeButton>Download order of payment</FakeButton>,
    body: () => (
      <>
        <Panel title="Assessment for BPLO-2026-00012" aside={<StatusChip status="for_payment" />}>
          <KeyValues items={[
            ["Business", "Nena's Sari-Sari Store"], ["Application", "Renewal, 2026"],
            ["Declared gross sales (2025)", peso(850000)], ["Assessed on", "Dec 12, 2026"],
          ]} />
          <DataTable
            head={["Fee", "Basis", "Amount"]} align={["left", "left", "right"]}
            rows={[...FEES.map((f) => [f.name, <span key="b" className="text-ink-soft">{f.basis}</span>, <span key="a" className="tabular whitespace-nowrap">{peso(f.amount)}</span>]), totalRow("Total to pay", FEE_TOTAL)]}
          />
        </Panel>
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="How to pay">
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-[14px]">
              <li>Download the order of payment, or note the application number.</li>
              <li>Pay at the City Treasurer&apos;s Office, Cabuyao City Hall, in cash or by manager&apos;s check.</li>
              <li>The BPLO records your official receipt. Your receipt and permit appear here, usually the same day.</li>
            </ol>
          </Panel>
          <Panel title="Payment history">
            <DataTable
              head={["Official receipt", "Paid on", "Amount"]} align={["left", "left", "right"]}
              rows={[["OR 2025-04418", "Jan 14, 2025", <span key="a" className="tabular whitespace-nowrap">{peso(11980)}</span>]]}
            />
            <div><FakeButton kind="secondary">View receipt</FakeButton></div>
          </Panel>
        </div>
      </>
    ),
  },
  permits: {
    title: "Permits",
    subtitle: "Your released business permits. Print one to display at your place of business.",
    plannedFor: "Sprint 4 (PK-25, PK-26)",
    actions: <div className="flex gap-2"><FakeButton kind="secondary">Download PDF</FakeButton><FakeButton>Print permit</FakeButton></div>,
    body: () => (
      <>
        <article className="mx-auto flex w-full max-w-[720px] flex-col gap-5 rounded-[var(--radius-ui)] border-2 border-accent bg-surface p-8 text-center">
          <div className="flex flex-col items-center gap-2">
            <LogoMark size={48} />
            <p className="text-[12px] uppercase tracking-[0.16em] text-ink-soft">Republic of the Philippines · City of Cabuyao, Laguna</p>
            <p className="text-[13px] font-semibold text-ink-soft">Business Permits and Licensing Office</p>
          </div>
          <div>
            <h2 className="font-display text-[34px] font-medium leading-tight">Mayor&apos;s Permit</h2>
            <p className="tabular whitespace-nowrap text-[14px] text-ink-soft">Permit no. BP-2026-00031 · Reference no. BPLO-2026-00011</p>
          </div>
          <p className="text-[14px] text-ink-soft">This permit is granted to</p>
          <div>
            <p className="font-display text-[26px] font-semibold">Mercado Laundry Hub</p>
            <p className="text-[14px]">Owned by Elena Mercado · Services</p>
            <p className="text-[14px] text-ink-soft">Brgy. Banay-Banay, City of Cabuyao, Laguna</p>
          </div>
          <div className="grid grid-cols-2 gap-4 border-t border-line pt-5 text-[14px]">
            <div><p className="text-[12px] text-ink-soft">Issued on</p><p className="font-semibold">Dec 10, 2026</p></div>
            <div><p className="text-[12px] text-ink-soft">Valid until</p><p className="font-semibold">Dec 31, 2026</p></div>
          </div>
        </article>
        <DataTable
          head={["Permit no.", "Business", "Issued", "Valid until", "Status"]}
          rows={PERMITS.filter((p) => p.owner === "Elena Mercado").map((p) => [
            <span key="n" className="tabular whitespace-nowrap font-semibold">{p.no}</span>, p.business, p.released, p.valid,
            p.active ? <Tag key="s" tone="ok">Active</Tag> : <Tag key="s">Expired</Tag>,
          ])}
        />
      </>
    ),
  },
};

// ---------- Reviewing office ----------

const office: Record<string, Screen> = {
  "completed-inspections": {
    title: "Completed inspections",
    subtitle: "Inspections your office has already recorded.",
    plannedFor: "Sprint 3 (PK-16)",
    body: () => (
      <DataTable
        head={["Business", "Application no.", "Inspected on", "Result", "Remarks"]}
        rows={[
          [<Two key="b" main="Sala Hardware Supply" sub="Brgy. Sala" />, <span key="n" className="tabular whitespace-nowrap">BPLO-2026-00009</span>, "Dec 8, 2026", <Tag key="r" tone="ok">Approved</Tag>, "Two extinguishers, both serviced."],
          [<Two key="b" main="Niugan Bakeshop" sub="Brgy. Niugan" />, <span key="n" className="tabular whitespace-nowrap">BPLO-2026-00004</span>, "Dec 3, 2026", <Tag key="r" tone="ok">Approved</Tag>, "Exit signs in place."],
          [<Two key="b" main="Kusina ni Mang Ben" sub="Brgy. Pulo" />, <span key="n" className="tabular whitespace-nowrap">BPLO-2026-00014</span>, "Dec 11, 2026", <Tag key="r" tone="bad">Returned</Tag>, "No fire extinguisher in the kitchen. Re-inspect after one is installed."],
        ]}
      />
    ),
  },
  "record-inspection": {
    title: "Record inspection result",
    subtitle: "BPLO-2026-00015 · Kusina ni Mang Ben",
    plannedFor: "Sprint 3 (PK-16)",
    body: () => (
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Panel title="Business">
          <KeyValues items={[
            ["Business name", "Kusina ni Mang Ben"], ["Owner", "Benjamin Ramos"],
            ["Business type", "Food"], ["Address", "Blk 4 Lot 12, Brgy. Pulo"],
            ["Application", "New, submitted Dec 9, 2026"], ["Forwarded by BPLO", "Dec 10, 2026"],
          ]} />
        </Panel>
        <Panel title="Inspection result">
          <FakeForm>
            <FakeInput label="Inspection date" type="date" value="2026-12-14" />
            <fieldset className="flex flex-col gap-2.5">
              <legend className="pb-2 text-[13px] font-medium">Result</legend>
              <FakeRadio name="result" label="Approved" note="The business meets this office's requirements." checked />
              <FakeRadio name="result" label="Returned" note="The owner must fix something. Say what in the remarks." />
            </fieldset>
            <FakeTextarea label="Remarks" value="Kitchen has a serviced extinguisher and a clear exit." />
            <div><FakeButton>Save result</FakeButton></div>
          </FakeForm>
        </Panel>
      </div>
    ),
  },
};

// ---------- BPLO admin ----------

const admin: Record<string, Screen> = {
  "review-application": {
    title: "Review application",
    subtitle: "BPLO-2026-00018 · Cabuyao Print Hub · New application",
    plannedFor: "Sprint 3 (PK-14, PK-15, PK-17)",
    body: () => (
      <>
        <Panel title="Business and owner" aside={<StatusChip status="under_document_review" />}>
          <KeyValues items={[
            ["Business name", "Cabuyao Print Hub"], ["Business type", "Services"],
            ["Address", "Unit 3, J.P. Rizal St., Brgy. Mamatid"], ["Capital", peso(250000)],
            ["Owner", "Andrea Villanueva"], ["Submitted", "Dec 13, 2026"],
          ]} />
        </Panel>
        <Panel title="Documents">
          <DataTable
            head={["Requirement", "File", "Status", ""]}
            rows={[
              ["DTI business name registration", "dti-certificate.pdf", <Tag key="s" tone="ok">Accepted</Tag>, ""],
              ["Barangay business clearance", "brgy-clearance.pdf", <Tag key="s" tone="ok">Accepted</Tag>, ""],
              ["Contract of lease or land title", "lease-contract.pdf", <Tag key="s" tone="info">Waiting for check</Tag>, <div key="a" className="flex gap-2"><FakeButton kind="secondary">Accept</FakeButton><FakeButton kind="danger">Reject</FakeButton></div>],
              ["Community tax certificate (cedula)", "cedula-2026.jpg", <Tag key="s" tone="info">Waiting for check</Tag>, <div key="a" className="flex gap-2"><FakeButton kind="secondary">Accept</FakeButton><FakeButton kind="danger">Reject</FakeButton></div>],
              ["Fire extinguisher service certificate", "fe-service.pdf", <Tag key="s" tone="ok">Accepted</Tag>, ""],
            ]}
          />
        </Panel>
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Forward to reviewing offices">
            <FakeForm>
              {OFFICES.map((o) => <FakeCheck key={o} label={o} checked={o !== "Sanitary / Health"} note={o === "Sanitary / Health" ? "Not needed for Services" : undefined} />)}
              <div><FakeButton>Forward for inspection</FakeButton></div>
            </FakeForm>
          </Panel>
          <Panel title="Decision">
            <FakeForm>
              <FakeRadio name="decision" label="Approve and assess fees" note="Available when every office has approved." />
              <FakeRadio name="decision" label="Return to the owner" checked />
              <FakeTextarea label="Remarks for the owner" value="Please upload a clearer copy of your cedula." />
              <div><FakeButton kind="danger">Return application</FakeButton></div>
            </FakeForm>
          </Panel>
        </div>
      </>
    ),
  },
  payments: {
    title: "Payments",
    subtitle: "Record payments made at the City Treasurer's Office and issue receipts.",
    plannedFor: "Sprint 4 (PK-23, PK-24)",
    body: () => (
      <>
        <Stats items={[["Waiting for payment", "3"], ["Paid today", "2"], ["Collected today", peso(24310)], ["Collected this month", peso(186540)]]} />
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <section className="flex flex-col gap-3">
            <h2 className="text-[19px] font-semibold">Waiting for payment</h2>
            <DataTable
              head={["Application no.", "Business", "Assessed", "Amount due"]} align={["left", "left", "left", "right"]}
              rows={APPS.filter((a) => a.status === "for_payment").map((a) => [
                <span key="n" className="tabular whitespace-nowrap font-semibold">{a.no}</span>, <Two key="b" main={a.business} sub={a.owner} />, "Dec 12, 2026",
                <span key="a" className="tabular whitespace-nowrap">{peso(a.amount)}</span>,
              ])}
            />
          </section>
          <Panel title="Record payment">
            <FakeForm>
              <FakeSelect label="Application" value="BPLO-2026-00012 · Nena's Sari-Sari Store" options={APPS.filter((a) => a.status === "for_payment").map((a) => `${a.no} · ${a.business}`)} />
              <FakeInput label="Official receipt number" value="OR 2026-05127" />
              <div className="grid gap-4 sm:grid-cols-2">
                <FakeInput label="Amount paid" value={peso(FEE_TOTAL)} />
                <FakeInput label="Payment date" type="date" value="2026-12-14" />
              </div>
              <p className="text-[12px] text-ink-soft">The amount must equal the assessed total of {peso(FEE_TOTAL)}.</p>
              <div><FakeButton>Record payment and issue receipt</FakeButton></div>
            </FakeForm>
          </Panel>
        </div>
      </>
    ),
  },
  "released-permits": {
    title: "Released permits",
    subtitle: "Every permit the BPLO has released, newest first.",
    plannedFor: "Sprint 4 (PK-25, PK-26)",
    actions: <FakeButton kind="secondary">Print list</FakeButton>,
    body: () => (
      <DataTable
        head={["Permit no.", "Business", "Owner", "Released", "Valid until", "Status"]}
        rows={PERMITS.map((p) => [
          <span key="n" className="tabular whitespace-nowrap font-semibold">{p.no}</span>, <Two key="b" main={p.business} sub={`Brgy. ${p.barangay}`} />, p.owner, p.released, p.valid,
          p.active ? <Tag key="s" tone="ok">Active</Tag> : <Tag key="s">Expired</Tag>,
        ])}
      />
    ),
  },
  "business-records": {
    title: "Business records",
    subtitle: "Every registered business in Cabuyao and its permit status.",
    plannedFor: "a later sprint",
    body: () => (
      <>
        <FakeForm>
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
            <FakeInput label="Search" value="" />
            <FakeSelect label="Barangay" value="All barangays" options={["All barangays"]} />
            <FakeSelect label="Business type" value="All types" options={["All types"]} />
          </div>
        </FakeForm>
        <DataTable
          head={["Business", "Type", "Owner", "Latest permit", "Status"]}
          rows={[
            ...PERMITS.filter((p) => p.active).map((p) => [<Two key="b" main={p.business} sub={`Brgy. ${p.barangay}`} />, p.type, p.owner, <span key="n" className="tabular whitespace-nowrap">{p.no}</span>, <Tag key="s" tone="ok">Permit active</Tag>]),
            ...APPS.filter((a) => a.status === "for_payment").map((a) => [<Two key="b" main={a.business} sub={`Brgy. ${a.barangay}`} />, a.type, a.owner, "Not yet released", <Tag key="s" tone="warn">For payment</Tag>]),
          ]}
        />
      </>
    ),
  },
  reports: {
    title: "Reports",
    subtitle: "Applications, permits and collections for a date range.",
    plannedFor: "Sprint 5 (PK-32)",
    actions: <FakeButton>Export PDF</FakeButton>,
    body: () => (
      <>
        <FakeForm>
          <div className="grid gap-4 sm:grid-cols-3">
            <FakeInput label="From" type="date" value="2026-12-01" />
            <FakeInput label="To" type="date" value="2026-12-14" />
            <FakeSelect label="Group by" value="Business type" options={["Business type", "Barangay"]} />
          </div>
        </FakeForm>
        <Stats items={[["Applications received", "42"], ["Permits released", "31"], ["Collections", peso(512480)], ["Average days to release", "3.4"]]} />
        <DataTable
          head={["Business type", "Applications", "Permits released", "Collections"]} align={["left", "right", "right", "right"]}
          rows={[
            ["Retail", "17", "13", peso(214300)], ["Services", "11", "8", peso(98760)], ["Food", "8", "6", peso(87420)],
            ["Wholesale", "4", "3", peso(84500)], ["Manufacturing", "2", "1", peso(27500)],
          ].map((r) => r.map((c, i) => (i ? <span key={i} className="tabular whitespace-nowrap">{c}</span> : c)))}
        />
      </>
    ),
  },
  "user-accounts": {
    title: "User accounts",
    subtitle: "BPLO and reviewing office staff, and the role each one has.",
    plannedFor: "Sprint 5 (PK-27)",
    actions: <FakeButton>Add staff account</FakeButton>,
    body: () => (
      <DataTable
        head={["Name", "Role", "Office", "Status", ""]}
        rows={[
          [<Two key="n" main="Maria Santos" sub="msantos@cabuyao.gov.ph" />, <Tag key="r" tone="info">BPLO admin</Tag>, "BPLO", <Tag key="s" tone="ok">Active</Tag>, <FakeButton key="e" kind="secondary">Edit</FakeButton>],
          [<Two key="n" main="Jose Reyes" sub="jreyes@cabuyao.gov.ph" />, <Tag key="r" tone="info">BPLO admin</Tag>, "BPLO", <Tag key="s" tone="ok">Active</Tag>, <FakeButton key="e" kind="secondary">Edit</FakeButton>],
          [<Two key="n" main="FO2 Mark Garcia" sub="mgarcia@bfp.gov.ph" />, <Tag key="r">Office staff</Tag>, "Fire (BFP)", <Tag key="s" tone="ok">Active</Tag>, <FakeButton key="e" kind="secondary">Edit</FakeButton>],
          [<Two key="n" main="Liza Fernandez" sub="lfernandez@cabuyao.gov.ph" />, <Tag key="r">Office staff</Tag>, "Zoning", <Tag key="s" tone="ok">Active</Tag>, <FakeButton key="e" kind="secondary">Edit</FakeButton>],
          [<Two key="n" main="Dr. Ana Cruz" sub="acruz@cabuyao.gov.ph" />, <Tag key="r">Office staff</Tag>, "Sanitary / Health", <Tag key="s">Deactivated</Tag>, <FakeButton key="e" kind="secondary">Edit</FakeButton>],
        ]}
      />
    ),
  },
  "required-documents": {
    title: "Required documents",
    subtitle: "Documents a business owner must upload with an application.",
    plannedFor: "Sprint 5 (PK-28)",
    actions: <FakeButton>Add document</FakeButton>,
    body: () => (
      <DataTable
        head={["Document", "Applies to", "Business types", "Type", "Status"]}
        rows={[
          ["DTI business name registration", "New only"], ["Barangay business clearance", "New and renewal"],
          ["Contract of lease or land title", "New only"], ["Community tax certificate (cedula)", "New and renewal"],
          ["Fire extinguisher service certificate", "New and renewal"], ["Previous business permit", "Renewal only"],
          ["Declaration of gross sales", "Renewal only"],
        ].map(([n, a]) => [<span key="n" className="font-semibold">{n}</span>, a, "All business types", "Required", <Tag key="s" tone="ok">Active</Tag>])}
      />
    ),
  },
  "fees-and-tax-rates": {
    title: "Fees and tax rates",
    subtitle: "The rates used to compute each application's assessment.",
    plannedFor: "Sprint 5 (PK-29)",
    actions: <FakeButton>Add fee</FakeButton>,
    body: () => (
      <>
        <FakeForm>
          <div className="max-w-[220px]"><FakeSelect label="Year" value="2026" options={["2026", "2025"]} /></div>
        </FakeForm>
        <DataTable
          head={["Fee", "Computed as", "Business type", "Rate", "Status"]} align={["left", "left", "left", "right", "left"]}
          rows={[
            ["Mayor's permit fee", "Fixed amount", "All", peso(1500)], ["Business tax", "Percent of capital", "Services", "0.70%"],
            ["Business tax", "Percent of gross sales", "Retail", "1.00%"], ["Garbage fee", "Fixed amount", "All", peso(300)],
            ["Sanitary inspection fee", "Fixed amount", "All", peso(200)], ["Barangay clearance fee", "Fixed amount", "All", peso(500)],
            ["Fire safety inspection fee", "Percent of the other fees", "All", "15.00%"],
          ].map(([n, c, t, r]) => [<span key="n" className="font-semibold">{n}</span>, c, t, <span key="r" className="tabular whitespace-nowrap">{r}</span>, <Tag key="s" tone="ok">Active</Tag>])}
        />
      </>
    ),
  },
  "reviewing-offices": {
    title: "Reviewing offices",
    subtitle: "Offices that inspect applications before a permit is released.",
    plannedFor: "Sprint 5 (PK-30)",
    actions: <FakeButton>Add office</FakeButton>,
    body: () => (
      <DataTable
        head={["Office", "Business types", "Staff", "Status", ""]}
        rows={[
          ["Zoning", "All business types", "2"], ["Fire (BFP)", "All business types", "3"],
          ["Sanitary / Health", "Food, Manufacturing", "2"], ["Barangay", "All business types", "18"],
        ].map(([o, t, s]) => [<span key="o" className="font-semibold">{o}</span>, t, <span key="s" className="tabular whitespace-nowrap">{s}</span>, <Tag key="st" tone="ok">Active</Tag>, <FakeButton key="e" kind="secondary">Edit</FakeButton>])}
      />
    ),
  },
  "activity-log": {
    title: "Activity log",
    subtitle: "Every change to settings, payments, permits and user roles, newest first.",
    plannedFor: "Sprint 5 (PK-31)",
    body: () => (
      <>
        <FakeForm>
          <div className="grid gap-4 sm:grid-cols-3">
            <FakeSelect label="Action" value="All actions" options={["All actions"]} />
            <FakeSelect label="Record" value="All records" options={["All records"]} />
            <FakeInput label="Date" type="date" value="" />
          </div>
        </FakeForm>
        <DataTable
          head={["Date and time", "User", "Action", "Record", "Details"]}
          rows={[
            ["Dec 14, 2026, 10:43 AM", "Maria Santos", <Tag key="a" tone="ok">Added</Tag>, "Permit", "BP-2026-00030 · Sala Hardware Supply"],
            ["Dec 14, 2026, 10:42 AM", "Maria Santos", <Tag key="a" tone="ok">Added</Tag>, "Payment", "OR 2026-05126 · Sala Hardware Supply"],
            ["Dec 14, 2026, 9:15 AM", "Jose Reyes", <Tag key="a" tone="info">Changed</Tag>, "Fee rate", "Garbage fee · ₱250.00 to ₱300.00"],
            ["Dec 14, 2026, 8:02 AM", "Jose Reyes", <Tag key="a">Signed in</Tag>, "Account", "—"],
            ["Dec 13, 2026, 4:30 PM", "Maria Santos", <Tag key="a" tone="info">Changed</Tag>, "User account", "Dr. Ana Cruz · deactivated"],
            ["Dec 13, 2026, 2:11 PM", "Maria Santos", <Tag key="a" tone="ok">Added</Tag>, "Reviewing office", "Barangay"],
          ]}
        />
      </>
    ),
  },
};

export const SCREENS: Record<Area, Record<string, Screen>> = { owner, admin, office };

// Extra preview screens that are reached from the sidebar's "Previews" group
// because they are not sidebar pages in the finished system.
export const EXTRA: Record<Area, { label: string; slug: string }[]> = {
  owner: [],
  admin: [{ label: "Review an application", slug: "review-application" }],
  office: [{ label: "Record an inspection", slug: "record-inspection" }],
};

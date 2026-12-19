import type { ReactNode } from "react";
import {
  DataTable, FakeButton, FakeForm, FakeInput, FakeSelect,
  Stats, Tag, Two, peso,
} from "./kit";
import { APPS, PERMITS } from "./sample";

export type Area = "owner" | "admin" | "office";
export type Screen = { title: string; subtitle: string; plannedFor: string; actions?: ReactNode; body: () => ReactNode };

// ---------- Business owner ----------
// Every business owner page is built (PK-22 and PK-26), so there are no previews.

const owner: Record<string, Screen> = {};

// ---------- Reviewing office ----------
// Every reviewing office page is built (PK-16), so there are no previews.

const office: Record<string, Screen> = {};

// ---------- BPLO admin ----------

const admin: Record<string, Screen> = {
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
  admin: [],
  office: [],
};

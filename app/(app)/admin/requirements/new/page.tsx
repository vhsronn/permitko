import type { Metadata } from "next";
import { PageHeading } from "../../../_components/page-heading";
import { RequirementForm } from "../requirement-form";

export const metadata: Metadata = { title: "Add document" };

export default function NewRequirementPage() {
  return (
    <>
      <PageHeading title="Add document" subtitle="New documents appear on the owner's checklist right away." />
      <RequirementForm />
    </>
  );
}

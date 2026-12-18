import type { Metadata } from "next";
import { PageHeading } from "../../../_components/page-heading";
import { OfficeForm } from "../office-form";

export const metadata: Metadata = { title: "Add office" };

export default function NewOfficePage() {
  return (
    <>
      <PageHeading title="Add office" subtitle="A new office can be assigned applications for the business types you choose." />
      <OfficeForm />
    </>
  );
}

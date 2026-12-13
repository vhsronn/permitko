import type { Metadata } from "next";
import { PageHeading } from "../../../_components/page-heading";
import { BusinessForm } from "../business-form";

export const metadata: Metadata = { title: "Add a business" };

export default function NewBusinessPage() {
  return (
    <>
      <PageHeading title="Add a business" subtitle="Enter the details as they appear on your DTI, SEC or CDA registration." />
      <BusinessForm />
    </>
  );
}

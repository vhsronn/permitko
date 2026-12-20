import { redirect } from "next/navigation";

// proxy.ts sends signed-in visitors to their dashboard before this runs.
export default function Home() {
  redirect("/login");
}

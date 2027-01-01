import type { Metadata } from "next";
import { Admin } from "@/components/Admin";
import { ToTop } from "@/components/ToTop";

export const metadata: Metadata = { title: "Manage the trip", robots: { index: false, follow: false } };

export default function AdminPage() {
  return <><Admin /><ToTop /></>;
}

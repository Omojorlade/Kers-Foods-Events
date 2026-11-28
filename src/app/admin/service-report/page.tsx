import { redirect } from "next/navigation";

// Retain old bookmarks without maintaining a second analytics dashboard.
export default function ServiceReportPage() {
  redirect("/admin/analytics#service-breakdown");
}

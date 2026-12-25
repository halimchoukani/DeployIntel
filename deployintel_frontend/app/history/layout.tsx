import type { Metadata } from "next";
import { Sidebar } from "@/components/dashboard/sidebar";
import { DashboardTopbar } from "@/components/dashboard/topbar";

export const metadata: Metadata = {
  title: "History & Audit Logs - DeployIntel",
  description: "Full deployment decision history and immutable audit log trail.",
};

export default function HistoryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <DashboardTopbar />
      <main className="ml-[220px] pt-14 min-h-screen">{children}</main>
    </div>
  );
}

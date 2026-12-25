import type { Metadata } from "next";
import { Sidebar } from "@/components/dashboard/sidebar";
import { DashboardTopbar } from "@/components/dashboard/topbar";

export const metadata: Metadata = {
  title: "Overview - DeployIntel",
  description: "Executive overview of deployment risk, firewall health, projects, and recent AI analyses.",
};

export default function OverviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <DashboardTopbar />
      <main className="ml-[220px] pt-14 min-h-screen">{children}</main>
    </div>
  );
}

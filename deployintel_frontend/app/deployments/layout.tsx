import type { Metadata } from "next";
import { Sidebar } from "@/components/dashboard/sidebar";
import { DashboardTopbar } from "@/components/dashboard/topbar";

export const metadata: Metadata = {
  title: "Deployments - DeployIntel",
  description: "Deployment firewall analyses, decisions, and version comparisons.",
};

export default function DeploymentsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <DashboardTopbar />
      <main className="ml-[220px] pt-14 min-h-screen">{children}</main>
    </div>
  );
}

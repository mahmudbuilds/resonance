import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import Navbar from "@/components/dashboard/Navbar";
import { HapticsProvider } from "@/components/haptics/HapticsProvider";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="studio-theme relative min-h-[100dvh] bg-background text-foreground flex flex-col">
      {/* Subtle morning-sky ambient wash at the top of the workspace */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[380px] -z-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_-15%,rgba(174,209,232,0.45),transparent_72%)] dark:bg-[radial-gradient(ellipse_75%_55%_at_50%_-15%,rgba(62,102,135,0.22),transparent_72%)]"
      />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        <DashboardSidebar />
        <Navbar />

        <main className="flex-1 min-w-0 flex flex-col">
          <HapticsProvider>{children}</HapticsProvider>
        </main>
      </div>
    </div>
  );
}

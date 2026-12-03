import { AppTopbar } from "@/components/app-shell/app-topbar";
import MemberMobileBottomNav from "./_components/mobile-bottom-nav";
import { MemberMobileMenu } from "./_components/mobile-menu";
import { MemberDesktopSidebar } from "./_components/member-desktop-sidebar";

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <AppTopbar portalLabel="Member Portal" profileHref="/member/profile" showCart menu={<MemberMobileMenu />} />
      {/* Tablets/computers: the sidebar shows by default (☰ hides/shows it). Phones: ☰ opens it as a drawer (mobile-menu.tsx). */}
      <div className="flex flex-1 overflow-hidden">
        <MemberDesktopSidebar />
        <main className="min-w-0 flex-1 overflow-y-auto p-4 pb-16 md:pb-4" style={{ background: 'var(--bg-dashboard)' }}>
          {children}
        </main>
      </div>
      <MemberMobileBottomNav />
    </div>
  );
}

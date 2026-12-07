"use client";

import { useRef, useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  PenLine,
  BookUp,
  ClipboardCheck,
  LayoutGrid,
  Home,
  BookOpen,
  Bookmark,
  CalendarDays,
  GraduationCap,
  CheckSquare,
  ClipboardList,
  Award,
  User,
  ChevronDown,
  ChevronLeft,
  BookCopy,
  Trophy,
  Heart,
  CalendarClock,
  MessageSquare,
  ShoppingBag,
  ShoppingCart,
  Bell,
  LogOut,
  Mail,
  ExternalLink,
  Newspaper,
  ArrowLeftRight,
  Store,
  Package,
  HeartHandshake,
  BookHeart,
  Sprout,
  FlaskConical,
  FolderOpen,
} from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";

interface NavItem {
  icon: React.ReactNode;
  key: string;
  href: string;
}

interface NavSection {
  key: string;
  icon: React.ReactNode;
  items: NavItem[];
}

function buildNavSections(t: (k: string) => string): NavSection[] {
  return [
    {
      key: "library",
      icon: <BookOpen size={16} />,
      items: [
        { icon: <BookOpen size={14} />, key: "browse_books", href: "/member/library" },
        { icon: <Bookmark size={14} />, key: "my_borrowings", href: "/member/borrowings" },
        { icon: <CalendarDays size={14} />, key: "reservations", href: "/member/reservations" },
        { icon: <ShoppingCart size={14} />, key: "my_cart", href: "/member/cart" },
        { icon: <ShoppingBag size={14} />, key: "my_orders", href: "/member/orders" },
        { icon: <Newspaper size={14} />, key: "news", href: "/member/news" },
        { icon: <PenLine size={14} />, key: "publish_book", href: "/member/publish" },
        { icon: <BookUp size={14} />, key: "my_books", href: "/member/publish/books" },
      ],
    },
    {
      key: "life_sciences",
      icon: <FlaskConical size={16} />,
      items: [
        { icon: <FolderOpen size={14} />, key: "life_sciences_folders", href: "/member/life-sciences" },
        { icon: <BookCopy size={14} />, key: "all_books", href: "/member/life-sciences/books" },
      ],
    },
    {
      key: "elearning",
      icon: <GraduationCap size={16} />,
      items: [
        { icon: <GraduationCap size={14} />, key: "browse_courses", href: "/member/e-learning" },
        { icon: <CheckSquare size={14} />, key: "my_courses", href: "/member/courses" },
        { icon: <ClipboardList size={14} />, key: "assessments", href: "/member/assessments" },
        { icon: <Award size={14} />, key: "certificates", href: "/member/certificates" },
        { icon: <CalendarClock size={14} />, key: "my_sessions", href: "/member/sessions" },
      ],
    },
    {
      key: "care",
      icon: <HeartHandshake size={16} />,
      items: [
        { icon: <Home size={14} />, key: "care_home", href: "/member/care" },
        { icon: <BookHeart size={14} />, key: "care_resources", href: "/member/care/resources" },
        { icon: <HeartHandshake size={14} />, key: "care_counseling", href: "/member/care/counseling" },
        { icon: <Sprout size={14} />, key: "care_rehab", href: "/member/care/rehabilitation" },
      ],
    },
    {
      key: "shop",
      icon: <ShoppingBag size={16} />,
      items: [
        { icon: <Store size={14} />, key: "shop_browse", href: "/member/shop" },
        { icon: <ShoppingCart size={14} />, key: "shop_cart", href: "/member/shop/cart" },
        { icon: <Package size={14} />, key: "shop_orders", href: "/member/shop/orders" },
      ],
    },
  ]
}

function buildSingleItems(t: (k: string) => string): NavItem[] {
  return [
    { icon: <LayoutGrid size={16} />, key: "services", href: "/member/services" },
    { icon: <ClipboardCheck size={16} />, key: "service_requests", href: "/member/services/requests" },
    { icon: <Bell size={16} />, key: "notifications", href: "/member/notifications" },
    { icon: <MessageSquare size={16} />, key: "messages", href: "/member/messages" },
    { icon: <Heart size={16} />, key: "favorites", href: "/member/favorites" },
    { icon: <Trophy size={16} />, key: "leaderboard", href: "/member/leaderboard" },
    { icon: <User size={16} />, key: "my_profile", href: "/member/profile" },
  ]
}

/** The member portal menu (beside the page on wide screens, in the drawer on phones). */
export default function MemberSidebar() {
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const router = useRouter();
  const navSections = buildNavSections(t);
  const singleItems = buildSingleItems(t);
  // Always full width now: the logo links home, and ☰ hides the whole sidebar.
  const collapsed = false;
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    library: true,
    life_sciences: false,
    elearning: false,
    shop: false,
    care: false,
  });
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const currentRoute = usePathname();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    router.push("/auth/login");
  };

  const toggleSection = (title: string) => {
    setExpandedSections((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const isActive = (href: string) => {
    if (href === "/member") return currentRoute === "/member";
    // Section overviews only light up on their own page, not on their sub-pages (e.g. Care → Read & Listen).
    // (A product page /member/shop/<id> still counts as "Browse Products".)
    if (href === "/member/care" || href === "/member/shop") return currentRoute === href || (href === "/member/shop" && /^\/member\/shop\/(?!cart|orders)[^/]+$/.test(currentRoute));
    // "Our Services" covers programme / sub-service pages, but not "My service requests".
    if (href === "/member/publish") return currentRoute === href;
    if (href === "/member/services") return currentRoute.startsWith(href) && !currentRoute.startsWith("/member/services/requests");
    // "Browse Folders" owns the folder pages, but not the flat All Books / reader pages.
    if (href === "/member/life-sciences") {
      return currentRoute === href || (currentRoute.startsWith("/member/life-sciences/") && !currentRoute.startsWith("/member/life-sciences/books"));
    }
    return currentRoute.startsWith(href);
  };

  return (
    <aside
      style={{
        width: collapsed ? 64 : 272,
        minWidth: collapsed ? 64 : 272,
        background: "var(--bg-sidebar)",
        borderRight: "1px solid var(--border)",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
        transition: "width 0.2s",
      }}
    >
      {/* Logo */}
      {/* Logo: back to the public home page. */}
      <Link
        href="/"
        aria-label="Kingdom Library — home"
        style={{
          padding: "14px 12px",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          gap: 10,
          cursor: "pointer",
          textDecoration: "none",
        }}
      >
        <div
          style={{
            width: 42,
            height: 42,
            minWidth: 42,
            background: "linear-gradient(135deg, var(--gold-dim), var(--gold))",
            borderRadius: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <BookCopy size={20} color="#fff" />
        </div>
        {!collapsed && (
          <div>
            <div
              className="cinzel"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "var(--gold)",
                lineHeight: 1.2,
              }}
            >
              KINGDOM
            </div>
            <div
              className="cinzel"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "var(--gold)",
                lineHeight: 1.2,
              }}
            >
              LIBRARY
            </div>
            <div
              style={{
                fontSize: 10,
                color: "var(--text-muted)",
                letterSpacing: 1,
              }}
            >
              {t("member.portal")}
            </div>
          </div>
        )}
      </Link>

      <div style={{ flex: 1, overflowY: "auto", padding: "6px 0" }}>
        {/* Dashboard home */}
        <Link
          href="/member"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "9px 14px",
            textDecoration: "none",
            fontSize: 16,
            background: isActive("/member")
              ? "rgba(212,168,67,0.12)"
              : "transparent",
            borderLeft: isActive("/member")
              ? "2px solid var(--gold)"
              : "2px solid transparent",
            color: isActive("/member")
              ? "var(--gold)"
              : "var(--text-secondary)",
            transition: "all 0.15s",
            marginBottom: 4,
          }}
        >
          <Home size={16} />
          {!collapsed && <span>{t("member.dashboard")}</span>}
        </Link>

        {/* Nav sections */}
        {!collapsed &&
          navSections.map((section) => (
            <div key={section.key}>
              <div
                onClick={() => toggleSection(section.key)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "9px 14px",
                  cursor: "pointer",
                  fontSize: 15,
                  fontWeight: 700,
                  color: "var(--text-muted)",
                  letterSpacing: 1,
                  transition: "color 0.15s",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.color = "var(--gold)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = "var(--text-muted)")
                }
              >
                {section.icon}
                <span style={{ flex: 1 }}>{t(`member.section_${section.key}`)}</span>
                {expandedSections[section.key] ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronLeft size={14} />
                )}
              </div>
              {expandedSections[section.key] &&
                section.items.map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "7px 14px 7px 36px",
                      textDecoration: "none",
                      fontSize: 15,
                      color: isActive(item.href)
                        ? "var(--gold)"
                        : "var(--text-secondary)",
                      background: isActive(item.href)
                        ? "rgba(212,168,67,0.08)"
                        : "transparent",
                      transition: "all 0.15s",
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive(item.href))
                        e.currentTarget.style.color = "var(--text-primary)";
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive(item.href))
                        e.currentTarget.style.color = "var(--text-secondary)";
                    }}
                  >
                    {item.icon}
                    <span>{t(`member.${item.key}`)}</span>
                  </Link>
                ))}
            </div>
          ))}

        {/* Single items */}
        {!collapsed && (
          <div
            style={{
              height: 1,
              background: "var(--border)",
              margin: "6px 12px",
            }}
          />
        )}
        {singleItems.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "9px 14px",
              textDecoration: "none",
              fontSize: 16,
              color: isActive(item.href)
                ? "var(--gold)"
                : "var(--text-secondary)",
              background: isActive(item.href)
                ? "rgba(212,168,67,0.12)"
                : "transparent",
              borderLeft: isActive(item.href)
                ? "2px solid var(--gold)"
                : "2px solid transparent",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => {
              if (!isActive(item.href))
                e.currentTarget.style.color = "var(--text-primary)";
            }}
            onMouseLeave={(e) => {
              if (!isActive(item.href))
                e.currentTarget.style.color = "var(--text-secondary)";
            }}
          >
            {item.icon}
            {!collapsed && <span>{t(`member.${item.key}`)}</span>}
          </Link>
        ))}
      </div>

      {/* User profile widget — pinned at bottom */}
      <div
        ref={profileRef}
        style={{
          borderTop: "1px solid var(--border)",
          padding: collapsed ? "10px 8px" : "10px 12px",
          position: "relative",
        }}
      >
        <button
          onClick={() => setProfileOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={profileOpen}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            width: "100%",
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 0,
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              minWidth: 32,
              borderRadius: "50%",
              background: "linear-gradient(135deg, var(--purple), var(--teal))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 13,
              fontWeight: 700,
              color: "white",
              flexShrink: 0,
            }}
          >
            {user?.firstName?.[0] ?? "G"}
          </div>
          {!collapsed && (
            <div style={{ textAlign: "left", minWidth: 0, flex: 1, overflow: "hidden" }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {user ? `${user.firstName} ${user.lastName}` : t("m_welcome.guest")}
              </div>
              <div style={{ fontSize: 10, color: "var(--gold)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {user?.roleName ?? t("auth.not_signed_in")}
              </div>
            </div>
          )}
        </button>

        {profileOpen && (
          <div
            role="menu"
            style={{
              position: "absolute",
              bottom: "calc(100% + 6px)",
              left: collapsed ? 64 : 12,
              minWidth: 200,
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              boxShadow: "0 -4px 24px rgba(0,0,0,0.18)",
              overflow: "hidden",
              zIndex: 50,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 14px",
                fontSize: 11,
                color: "var(--text-muted)",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <Mail size={13} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user?.email ?? "—"}
              </span>
            </div>
            <a
              href="/member/profile"
              onClick={() => setProfileOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 14px",
                fontSize: 12,
                color: "var(--text-secondary)",
                textDecoration: "none",
              }}
            >
              <User size={13} /> {t("member.my_profile")} <ExternalLink size={11} style={{ marginLeft: "auto", opacity: 0.5 }} />
            </a>
            {/* Staff can use both portals — link back to the admin dashboard */}
            {user && user.role !== "member" && (
              <Link
                href="/dashboard"
                role="menuitem"
                onClick={() => setProfileOpen(false)}
                style={{ display: "flex", alignItems: "center", gap: 9, padding: "11px 14px", fontSize: 13, fontWeight: 600, color: "var(--gold)", textDecoration: "none", borderTop: "1px solid var(--border)" }}
              >
                <ArrowLeftRight size={13} /> Switch to Admin Dashboard
              </Link>
            )}
            <button
              onClick={handleLogout}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 14px",
                fontSize: 12,
                color: "var(--red)",
                background: "none",
                border: "none",
                borderTop: "1px solid var(--border)",
                width: "100%",
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <LogOut size={13} /> {t("auth.log_out")}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

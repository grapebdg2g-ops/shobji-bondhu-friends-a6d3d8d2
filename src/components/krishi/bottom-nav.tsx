import type { CSSProperties } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Home, User, TrendingUp, MessageCircle, ShoppingBag } from "lucide-react";
import { useDirectThreads } from "@/hooks/use-direct-messages";
import { useGroupThreads } from "@/hooks/use-group-chats";
import { useCartCount } from "@/lib/store";
import { toBn } from "@/lib/bn";

type Tab = {
  to: "/dashboard" | "/prices" | "/messages" | "/profile";
  label: string;
  Icon: typeof Home;
};

const LEFT: Tab[] = [
  { to: "/dashboard", label: "হোম", Icon: Home },
  { to: "/prices", label: "বাজার", Icon: TrendingUp },
];

const RIGHT: Tab[] = [
  { to: "/messages", label: "মেসেজ", Icon: MessageCircle },
  { to: "/profile", label: "প্রোফাইল", Icon: User },
];

// Center notch (circle cutout with curved edges flowing into the top & bottom
// borders) carved out of the bar background via an SVG mask. The 160x64 SVG
// sits centered at the top; side slabs and a bottom strip fill the rest.
const NOTCH_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='64'%3E%3Cpath fill='black' fill-rule='evenodd' d='M0 0h160v64H0ZM46 32a32 32 0 1 0 64 0a32 32 0 1 0 -64 0Z'/%3E%3C/svg%3E";
const SOLID = "linear-gradient(#000, #000)";
const notchMaskStyle: CSSProperties = {
  WebkitMaskImage: `url("${NOTCH_SVG}"), ${SOLID}, ${SOLID}, ${SOLID}`,
  maskImage: `url("${NOTCH_SVG}"), ${SOLID}, ${SOLID}, ${SOLID}`,
  WebkitMaskPosition: "center top, left top, right top, center bottom",
  maskPosition: "center top, left top, right top, center bottom",
  WebkitMaskSize:
    "160px 64px, calc(50% - 80px) 100%, calc(50% - 80px) 100%, 160px calc(100% - 64px)",
  maskSize: "160px 64px, calc(50% - 80px) 100%, calc(50% - 80px) 100%, 160px calc(100% - 64px)",
  WebkitMaskRepeat: "no-repeat",
  maskRepeat: "no-repeat",
};

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const cartCount = useCartCount();
  const { unreadCount: dmUnread } = useDirectThreads();
  const { unreadCount: groupUnread } = useGroupThreads();
  const msgUnread = dmUnread + groupUnread;
  const isActive = (to: string) => pathname === to || pathname.startsWith(to + "/");
  const storeActive = isActive("/store");

  return (
    <nav aria-label="মূল মেনু" className="md:hidden fixed bottom-0 inset-x-0 z-40">
      <div className="relative" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div
          aria-hidden
          className="absolute inset-0 border-t border-border bg-card/95 backdrop-blur-xl"
          style={notchMaskStyle}
        />
        <svg
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
          width="160"
          height="64"
          viewBox="0 0 160 64"
        >
          <circle
            cx="80"
            cy="32"
            r="32.5"
            fill="none"
            strokeWidth="1"
            style={{ stroke: "var(--border)" }}
          />
        </svg>
        <div className="relative grid grid-cols-5 items-end h-16">
          {LEFT.map((t) => (
            <TabBtn key={t.to} tab={t} active={isActive(t.to)} />
          ))}

          <div className="flex justify-center">
            {/* The store sits in the raised centre slot: the one place every screen can reach. */}
            <Link
              to="/store"
              aria-label={cartCount ? `স্টোর, কার্টে ${cartCount}টি পণ্য` : "স্টোর"}
              aria-current={storeActive ? "page" : undefined}
              className={`absolute left-1/2 top-1 h-14 w-14 -translate-x-1/2 rounded-full flex flex-col items-center justify-center text-white shadow-lg ring-4 transition duration-200 active:scale-95 ${storeActive ? "ring-primary/25" : "ring-transparent"}`}
              style={{ background: "var(--gradient-brand)" }}
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={2.4} />
              <span className="text-[10px] font-bold mt-0.5 leading-none">স্টোর</span>
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-black leading-none text-white ring-2 ring-card">
                  {cartCount > 99 ? "৯৯+" : toBn(cartCount)}
                </span>
              )}
            </Link>
          </div>

          {RIGHT.map((t) => (
            <TabBtn
              key={t.to}
              tab={t}
              active={isActive(t.to) || (t.to === "/messages" && pathname.startsWith("/groups/"))}
              badge={t.to === "/messages" ? msgUnread : 0}
            />
          ))}
        </div>
      </div>
    </nav>
  );
}

function TabBtn({ tab, active, badge = 0 }: { tab: Tab; active: boolean; badge?: number }) {
  return (
    <Link
      to={tab.to}
      className={`h-16 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
        active ? "text-primary" : "text-muted-foreground"
      }`}
    >
      <span className="relative">
        <tab.Icon className="h-5 w-5" strokeWidth={active ? 2.6 : 2} />
        {badge > 0 && (
          <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-black leading-none text-destructive-foreground">
            {badge > 99 ? "৯৯+" : badge.toLocaleString("bn-BD")}
          </span>
        )}
      </span>
      <span>{tab.label}</span>
    </Link>
  );
}

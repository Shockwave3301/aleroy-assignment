import { ChartColumnIcon, CreditCardIcon, KeyRoundIcon, MoonIcon, SunIcon, UsersIcon } from "lucide-react";
import type { ReactNode } from "react";
import { NavLink } from "react-router";
import type { Permissions } from "@/api/types";
import { brand } from "@/brands";
import { shellCopy } from "@/components/app-shell.copy";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserSwitcher } from "@/components/user-switcher";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/cn";

/** Brand features decide which pages exist; permissions decide which of them this user sees. */
function listNavItems(permissions: Permissions) {
  return [
    { to: "/keys", label: shellCopy.nav.keys, Icon: KeyRoundIcon, enabled: true },
    { to: "/usage", label: shellCopy.nav.usage, Icon: ChartColumnIcon, enabled: true },
    { to: "/members", label: shellCopy.nav.members, Icon: UsersIcon, enabled: true },
    {
      to: "/billing",
      label: shellCopy.nav.billing,
      Icon: CreditCardIcon,
      enabled: brand.features.billing && permissions.billing_view,
    },
  ].filter((item) => item.enabled);
}

export function AppShell({ children }: { children: ReactNode }) {
  const session = useSession();
  const { theme, toggle } = useTheme();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-border bg-sidebar md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 px-4 py-4">
          <brand.Logo className="size-6 text-brand-mark" />
          <span className="text-sm font-semibold leading-tight text-balance">{brand.consoleName}</span>
        </div>
        <nav aria-label={shellCopy.navLabel} className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:pb-4">
          {listNavItems(session.permissions).map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2 whitespace-nowrap rounded-control px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring",
                  isActive ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:bg-accent",
                )
              }
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <p className="hidden px-4 pb-4 text-xs text-muted-foreground md:block">
          {shellCopy.support}:{" "}
          <a className="underline underline-offset-2" href={`mailto:${brand.supportEmail}`}>
            {brand.supportEmail}
          </a>
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 md:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-medium">{session.organization.name}</span>
            <Badge>{session.role_label}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <UserSwitcher currentUserId={session.user.id} />
            <Button
              variant="ghost"
              size="icon"
              aria-label={theme === "dark" ? shellCopy.themeToLight : shellCopy.themeToDark}
              onClick={toggle}
            >
              {theme === "dark" ? <SunIcon aria-hidden="true" /> : <MoonIcon aria-hidden="true" />}
            </Button>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

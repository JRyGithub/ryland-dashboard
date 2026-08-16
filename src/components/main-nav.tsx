"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  LayoutDashboardIcon,
  WalletIcon,
  ReceiptIcon,
  CalendarClockIcon,
  ListTodoIcon,
  SettingsIcon,
  SunIcon,
  MoonIcon,
  MonitorIcon,
  LogOutIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/income", label: "Income", icon: WalletIcon },
  { href: "/expenditures", label: "Expenditures", icon: ReceiptIcon },
  { href: "/bills", label: "Bills", icon: CalendarClockIcon },
  { href: "/todos", label: "Todos", icon: ListTodoIcon },
];

const navItemBase =
  "flex-1 flex-col items-center gap-0.5 rounded-none border-2 border-transparent px-1 py-1.5 text-[0.7rem] font-bold transition-colors sm:flex-none sm:flex-row sm:justify-center sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm";

const navItemState = (active: boolean) =>
  active
    ? "border-border bg-primary text-primary-foreground shadow-brutal-sm"
    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground";

export const MainNav = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { setTheme } = useTheme();
  const settingsActive = pathname.startsWith("/settings");

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <nav className="mt-2 flex gap-1">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn("flex", navItemBase, navItemState(active))}
          >
            <Icon className="size-4 shrink-0" />
            <span>{label}</span>
          </Link>
        );
      })}
      <Link
        href="/settings"
        className={cn(
          "hidden sm:flex",
          navItemBase,
          navItemState(settingsActive),
        )}
      >
        <SettingsIcon className="size-4 shrink-0" />
        <span>Settings</span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            "flex sm:hidden",
            navItemBase,
            navItemState(settingsActive),
          )}
        >
          <SettingsIcon className="size-4 shrink-0" />
          <span>Settings</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => router.push("/settings")}>
            <SettingsIcon />
            Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Theme</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => setTheme("light")}>
              <SunIcon />
              Light
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTheme("dark")}>
              <MoonIcon />
              Dark
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTheme("system")}>
              <MonitorIcon />
              System
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleSignOut}>
            <LogOutIcon />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
};

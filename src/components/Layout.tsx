import { NavLink, Outlet, useNavigation } from "react-router";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/todos", label: "Todos" },
  { to: "/planner", label: "Planner" },
  { to: "/qr-scanner", label: "QR scanner" },
];

export default function Layout() {
  const navigation = useNavigation();

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-x-7 gap-y-3 px-6 py-4">
          <NavLink
            to="/"
            aria-label="TWD home"
            className="rounded-md border-2 border-brand px-2.5 py-0.5 font-extrabold tracking-[0.12em] text-brand"
          >
            TWD
          </NavLink>
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1 text-sm font-medium">
            {LINKS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3 py-1.5 transition-colors",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main
        aria-busy={navigation.state === "loading"}
        className={cn(
          "mx-auto max-w-[1100px] px-6 py-10 transition-opacity",
          navigation.state === "loading" && "opacity-60"
        )}
      >
        <Outlet />
      </main>
    </div>
  );
}

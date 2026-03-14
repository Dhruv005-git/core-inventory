import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Package, 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  ArrowRightLeft, 
  Settings2, 
  Box, 
  History, 
  Warehouse, 
  MapPin, 
  UserCircle, 
  LogOut,
  Layers
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const navGroups = [
  {
    title: "Overview",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ]
  },
  {
    title: "Inventory",
    items: [
      { name: "Products", href: "/products", icon: Package },
      { name: "Stock Overview", href: "/stock", icon: Box },
    ]
  },
  {
    title: "Operations",
    items: [
      { name: "Receipts", href: "/receipts", icon: ArrowDownToLine },
      { name: "Deliveries", href: "/deliveries", icon: ArrowUpFromLine },
      { name: "Transfers", href: "/transfers", icon: ArrowRightLeft },
      { name: "Adjustments", href: "/adjustments", icon: Settings2 },
      { name: "Move History", href: "/moves", icon: History },
    ]
  },
  {
    title: "Settings",
    items: [
      { name: "Warehouses", href: "/warehouses", icon: Warehouse },
      { name: "Locations", href: "/locations", icon: MapPin },
    ]
  }
];

export function Sidebar() {
  const [location] = useLocation();
  const { user, logoutUser } = useAuth();

  return (
    <div className="flex flex-col w-64 h-screen bg-sidebar border-r border-sidebar-border text-sidebar-foreground">
      <div className="flex items-center gap-3 px-6 py-6 border-b border-sidebar-border/50">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-white shadow-lg shadow-primary/20">
          <Layers className="w-5 h-5" />
        </div>
        <span className="font-display font-bold tracking-wide text-xl">CoreInventory</span>
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6 scrollbar-hide">
        {navGroups.map((group) => (
          <div key={group.title}>
            <div className="px-3 mb-2 text-xs font-semibold tracking-wider text-sidebar-foreground/50 uppercase">
              {group.title}
            </div>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = location === item.href || (location.startsWith(item.href) && item.href !== "/");
                return (
                  <Link key={item.name} href={item.href}>
                    <div className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer",
                      isActive 
                        ? "bg-sidebar-accent text-white shadow-sm" 
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-white"
                    )}>
                      <item.icon className={cn("w-4 h-4", isActive ? "text-primary" : "text-sidebar-foreground/50")} />
                      {item.name}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-sidebar-border/50 bg-sidebar-accent/20">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
            {user?.name?.charAt(0) || user?.loginId?.charAt(0) || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.name || user?.loginId}</p>
            <p className="text-xs text-sidebar-foreground/50 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={logoutUser}
          className="flex items-center justify-center w-full gap-2 px-3 py-2 text-sm font-medium text-sidebar-foreground/70 rounded-lg hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
}

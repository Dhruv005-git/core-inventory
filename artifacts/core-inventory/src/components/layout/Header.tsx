import { useLocation } from "wouter";
import { Bell, Search } from "lucide-react";

export function Header() {
  const [location] = useLocation();
  
  // Format path to title
  const pathParts = location.split("/").filter(Boolean);
  const title = pathParts.length > 0 
    ? pathParts[0].charAt(0).toUpperCase() + pathParts[0].slice(1)
    : "Dashboard";

  return (
    <header className="h-16 px-8 flex items-center justify-between bg-background border-b border-border/50 sticky top-0 z-10">
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-display font-semibold text-foreground">{title}</h1>
      </div>
      
      <div className="flex items-center gap-4">
        <div className="relative group">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <input 
            type="text" 
            placeholder="Quick search..." 
            className="w-64 pl-9 pr-4 py-2 text-sm bg-muted/50 border border-transparent rounded-full focus:outline-none focus:bg-background focus:border-primary/30 focus:ring-4 focus:ring-primary/10 transition-all duration-200"
          />
        </div>
        <button className="p-2 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full border border-background"></span>
        </button>
      </div>
    </header>
  );
}

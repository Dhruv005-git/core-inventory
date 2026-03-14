import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { AuthProvider } from "@/hooks/use-auth";
import { AppLayout } from "@/components/layout/AppLayout";

import { Login } from "@/pages/Login";
import { Signup } from "@/pages/Signup";
import { Dashboard } from "@/pages/Dashboard";
import { Products } from "@/pages/Products";
import { Warehouses } from "@/pages/Warehouses";
import { Locations } from "@/pages/Locations";
import { Receipts } from "@/pages/Receipts";
import { Deliveries } from "@/pages/Deliveries";
import { Transfers } from "@/pages/Transfers";
import { Stock } from "@/pages/Stock";
import { Moves } from "@/pages/Moves";
import { Adjustments } from "@/pages/Adjustments";
import { ForgotPassword } from "@/pages/ForgotPassword";
import NotFound from "@/pages/not-found";

// Global fetch interceptor for auth token injection
const originalFetch = window.fetch;
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const token = localStorage.getItem("coreinventory_token");
  const headers = new Headers(init?.headers);
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return originalFetch(input, { ...init, headers });
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoutes() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/products" component={Products} />
        <Route path="/warehouses" component={Warehouses} />
        <Route path="/locations" component={Locations} />
        <Route path="/receipts" component={Receipts} />
        <Route path="/deliveries" component={Deliveries} />
        <Route path="/transfers" component={Transfers} />
        <Route path="/adjustments" component={Adjustments} />
        <Route path="/stock" component={Stock} />
        <Route path="/moves" component={Moves} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/*" component={ProtectedRoutes} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

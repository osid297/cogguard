import React, { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Vault from "@/pages/vault";
import VaultNew from "@/pages/vault-new";
import Analyze from "@/pages/analyze";
import CognitiveMonitor from "@/pages/cognitive";
import DecisionEngine from "@/pages/decision";
import Unlock from "@/pages/unlock";

import { Layout } from "@/components/layout";

const queryClient = new QueryClient();

function Router() {
  const [location] = useLocation();

  if (location === "/unlock") {
    return <Unlock />;
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/vault/new" component={VaultNew} />
        <Route path="/vault" component={Vault} />
        <Route path="/analyze" component={Analyze} />
        <Route path="/cognitive" component={CognitiveMonitor} />
        <Route path="/decision" component={DecisionEngine} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

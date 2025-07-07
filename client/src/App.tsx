import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Journal from "@/pages/journal";
import Journals from "@/pages/journals";
import Insights from "@/pages/insights";
import Conversation from "@/pages/conversation";
import KnowledgeGraph from "@/pages/knowledge-graph";
import Profile from "@/pages/profile";
import Login from "@/pages/login";
import Register from "@/pages/register";
import OnboardingTest from "@/pages/onboarding-test";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl font-light text-foreground tracking-wide mb-4">मनन</div>
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/register" component={Register} />
        <Route path="/login" component={Login} />
        <Route path="/" component={Login} />
        <Route component={Login} />
      </Switch>
    );
  }

  return (
    <Switch>
      <Route path="/" component={Journal} />
      <Route path="/journal" component={Journal} />
      <Route path="/journals" component={Journals} />
      <Route path="/insights" component={Insights} />
      <Route path="/knowledge-graph" component={KnowledgeGraph} />
      <Route path="/profile" component={Profile} />
      <Route path="/journal/conversation/:id" component={Conversation} />
      <Route path="/onboarding-test" component={OnboardingTest} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

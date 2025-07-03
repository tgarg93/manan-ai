import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Journal from "@/pages/journal";
import Journals from "@/pages/journals";
import Insights from "@/pages/insights";
import Conversation from "@/pages/conversation";
import KnowledgeGraph from "@/pages/knowledge-graph";
import Profile from "@/pages/profile";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Journal} />
      <Route path="/journal" component={Journal} />
      <Route path="/journals" component={Journals} />
      <Route path="/insights" component={Insights} />
      <Route path="/knowledge-graph" component={KnowledgeGraph} />
      <Route path="/profile" component={Profile} />
      <Route path="/journal/conversation/:id" component={Conversation} />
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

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
import OnboardingFlow from "@/components/onboarding-flow-simple";
import { useState, useEffect } from "react";
import logoImage from "@assets/ChatGPT Image Jul 12, 2025, 09_36_18 PM_1752555687239.png";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);

  useEffect(() => {
    if (isAuthenticated && user) {
      // Check server-side onboarding status first, then fall back to localStorage
      const serverOnboardingComplete = (user as any).onboardingCompleted;
      
      // TEMP: Force onboarding to show for testing the intro animation
      console.log('Onboarding check:', { serverOnboardingComplete, user });
      // if (serverOnboardingComplete) {
      //   setHasCompletedOnboarding(true);
      //   setCheckingOnboarding(false);
      // } else {
        // Fall back to localStorage check for backward compatibility
        const onboardingData = localStorage.getItem('onboardingData');
        const hasData = onboardingData && JSON.parse(onboardingData).name;
        console.log('LocalStorage check:', { onboardingData, hasData });
        // TEMP: Force show onboarding
        setHasCompletedOnboarding(false);
        setCheckingOnboarding(false);
      // }
    } else if (!isLoading) {
      // User is not authenticated, don't show onboarding
      setHasCompletedOnboarding(true); // Skip onboarding check for unauthenticated users
      setCheckingOnboarding(false);
    }
  }, [isAuthenticated, user, isLoading]);

  if (isLoading || checkingOnboarding) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-6">
          <img 
            src={logoImage} 
            alt="Manan" 
            className="w-20 h-20 object-contain mx-auto"
          />
          <div className="text-3xl font-bold text-foreground">Manan</div>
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

  // Show onboarding flow if authenticated user hasn't completed it
  if (isAuthenticated && !hasCompletedOnboarding) {
    return (
      <OnboardingFlow
        onComplete={(data) => {
          localStorage.setItem('onboardingData', JSON.stringify(data));
          localStorage.setItem('onboardingCompleted', 'true');
          localStorage.setItem('showOnboardingComplete', 'true');
          setHasCompletedOnboarding(true);
        }}
        onSkip={() => {
          // Skip to main app if user chooses to skip
          setHasCompletedOnboarding(true);
        }}
        saveToServer={true}
      />
    );
  }

  // Check if user just completed onboarding and should go to knowledge graph
  const showComplete = localStorage.getItem('showOnboardingComplete');
  if (showComplete === 'true') {
    localStorage.removeItem('showOnboardingComplete');
    return <KnowledgeGraph />;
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

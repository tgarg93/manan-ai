import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Brain, Network, Lightbulb, Play } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import NavigationHeader from "@/components/navigation-header";
import KnowledgeGraphViz from "@/components/knowledge-graph-viz";
import KnowledgeGraphSync from "@/components/knowledge-graph-sync";
import ReactMarkdown from "react-markdown";

export default function KnowledgeGraph() {
  const [searchParams] = useState(() => new URLSearchParams(window.location.search));
  const isOnboardingComplete = searchParams.get('onboarding') === 'complete';
  const [showCompletionMessage, setShowCompletionMessage] = useState(false);
  
  // Clear URL parameter and show completion message
  useEffect(() => {
    if (isOnboardingComplete) {
      setShowCompletionMessage(true);
      const url = new URL(window.location.href);
      url.searchParams.delete('onboarding');
      window.history.replaceState({}, '', url.pathname);
      
      // Hide completion message after 5 seconds
      setTimeout(() => {
        setShowCompletionMessage(false);
      }, 5000);
    }
  }, [isOnboardingComplete]);
  const { data: knowledgeGraph, isLoading: graphLoading, error: graphError } = useQuery({
    queryKey: ["/api/knowledge-graph"], // Stable key but no caching
    staleTime: 0, // Always consider stale - refetch each time
    gcTime: 0, // No cache retention
    retry: 1,
    refetchOnWindowFocus: false, // Don't refetch unnecessarily
    refetchOnMount: true, // Refetch when component mounts
  });

  const [personalInsights, setPersonalInsights] = useState<any>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState<any>(null);

  // Manual fetch function for personal insights
  const fetchPersonalInsights = async () => {
    try {
      setInsightsLoading(true);
      setInsightsError(null);
      const response = await apiRequest("GET", "/api/personal-insights");
      const data = await response.json();
      setPersonalInsights(data);
    } catch (error) {
      setInsightsError(error);
      console.error("Failed to fetch personal insights:", error);
    } finally {
      setInsightsLoading(false);
    }
  };

  // Load personal insights automatically when knowledge graph is ready
  useEffect(() => {
    if (!graphLoading && knowledgeGraph) {
      fetchPersonalInsights();
    }
  }, [graphLoading, knowledgeGraph]); // Refresh when graph changes too

  const refetchInsights = () => {
    fetchPersonalInsights();
  };

  if (graphLoading && !graphError) {
    return (
      <div className="min-h-screen bg-background">
        <NavigationHeader />
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="flex flex-col items-center justify-center h-64 space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-muted-foreground">Loading your knowledge graph...</p>
          </div>
        </div>
      </div>
    );
  }

  if (graphError || (knowledgeGraph && (!knowledgeGraph.nodes || knowledgeGraph.nodes.length === 0))) {
    // Show onboarding completion message if coming from onboarding
    if (isOnboardingComplete) {
      return (
        <div className="min-h-screen bg-background">
          <NavigationHeader />
          <div className="max-w-4xl mx-auto px-6 py-8">
            <div className="text-center space-y-8">
              <div className="space-y-4">
                <Brain className="h-16 w-16 text-purple-500 mx-auto" />
                <h1 className="text-3xl font-bold text-foreground">Welcome to Your Knowledge Graph!</h1>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                  I've created your first journal entry from your onboarding responses and extracted initial insights about your goals, values, and aspirations. 
                  Your personal knowledge graph is already starting to take shape!
                </p>
              </div>
              
              <div className="bg-muted/50 border border-border rounded-lg p-6 max-w-2xl mx-auto">
                <h2 className="text-lg font-semibold text-foreground mb-4">What happens next?</h2>
                <div className="space-y-3 text-left">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-purple-500 text-white text-sm flex items-center justify-center font-semibold mt-0.5">✓</div>
                    <p className="text-muted-foreground">I've created your first journal entry based on your onboarding responses</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-purple-500 text-white text-sm flex items-center justify-center font-semibold mt-0.5">✓</div>
                    <p className="text-muted-foreground">Your initial insights have been analyzed and your knowledge graph is seeded</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-purple-500 text-white text-sm flex items-center justify-center font-semibold mt-0.5">→</div>
                    <p className="text-muted-foreground">Continue journaling to expand your graph and discover deeper patterns</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 justify-center">
                <Button 
                  onClick={() => {
                    setShowCompletionMessage(false);
                    window.location.reload();
                  }} 
                  size="lg"
                  className="px-8 py-4 text-lg"
                  variant="outline"
                >
                  View Your Knowledge Graph
                </Button>
                <Button 
                  onClick={() => window.location.href = '/journal'} 
                  size="lg"
                  className="px-8 py-4 text-lg"
                >
                  Continue Journaling
                </Button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Regular error state for existing users
    return (
      <div className="min-h-screen bg-background">
        <NavigationHeader />
        <div className="max-w-4xl mx-auto px-6 py-8">
          <Alert className="mb-6">
            <AlertDescription>
              Unable to load your knowledge graph. This might be because you haven't created any journal entries yet, or there was a connection issue.
            </AlertDescription>
          </Alert>
          <div className="text-center">
            <p className="text-muted-foreground mb-4">Start by creating your first journal entry to build your knowledge graph.</p>
            <Button onClick={() => window.location.href = '/journal'}>
              Create First Entry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const graph = knowledgeGraph as any;
  const insights = personalInsights as any;
  const nodes = graph?.nodes || [];
  const relationships = graph?.relationships || [];

  return (
    <div className="min-h-screen bg-background">
      <NavigationHeader />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="space-y-8">
          {/* Onboarding completion message */}
          {showCompletionMessage && (
            <div className="bg-gradient-to-r from-purple-500/10 via-blue-500/10 to-green-500/10 border border-purple-500/20 rounded-lg p-6 text-center">
              <div className="flex items-center justify-center gap-3 mb-4">
                <Brain className="h-8 w-8 text-purple-400" />
                <h2 className="text-2xl font-bold text-foreground">Welcome to Your Knowledge Graph!</h2>
              </div>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                I've analyzed your onboarding responses and created your first journal entry. Your personal knowledge graph is now seeded with initial insights about your goals, values, and aspirations!
              </p>
            </div>
          )}

          {/* Page Header */}
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center gap-3">
              <Brain className="h-8 w-8 text-purple-400" />
              <h1 className="text-3xl font-bold text-foreground">
                Personal Knowledge Graph
              </h1>
            </div>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              AI-extracted insights and patterns from your journal entries
            </p>
          </div>

          {/* Sync Status */}
          <KnowledgeGraphSync />

          {/* Visual Knowledge Graph */}
          {nodes.length > 0 && relationships.length > 0 && (
            <KnowledgeGraphViz nodes={nodes} relationships={relationships} />
          )}

          {/* Personal Insights */}
          {insights && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Lightbulb className="h-5 w-5 text-yellow-400" />
                      Personal Insights
                    </CardTitle>
                    <CardDescription>
                      AI-generated insights based on your knowledge patterns
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={refetchInsights}
                    disabled={insightsLoading}
                    className="shrink-0"
                  >
                    {insightsLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Refresh"
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="prose prose-invert max-w-none text-foreground leading-relaxed">
                    <ReactMarkdown>
                      {insights?.insights || "Loading insights..."}
                    </ReactMarkdown>
                  </div>
                  <div className="flex gap-4 text-sm text-muted-foreground">
                    <span>Nodes: {insights.nodeCount || 0}</span>
                    <span>Relationships: {insights.relationshipCount || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Knowledge Nodes */}
          {nodes.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Network className="h-5 w-5 text-blue-400" />
                  Knowledge Nodes ({nodes.length})
                </CardTitle>
                <CardDescription>
                  Core concepts and patterns extracted from your reflections
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {nodes.slice(0, 12).map((node: any) => (
                    <div
                      key={node.id}
                      className="p-4 border border-neutral-800/50 rounded-lg bg-neutral-900/20 hover:bg-neutral-900/40 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <Badge variant="outline" className="text-xs">
                          {node.type}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {Math.round(node.confidence * 100)}%
                        </span>
                      </div>
                      <h3 className="font-medium text-foreground mb-1 line-clamp-2">
                        {node.label}
                      </h3>
                      {node.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {node.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                {nodes.length > 12 && (
                  <div className="mt-4 text-center">
                    <p className="text-sm text-muted-foreground">
                      And {nodes.length - 12} more nodes...
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Empty State */}
          {nodes.length === 0 && !graphLoading && (
            <Card>
              <CardContent className="text-center py-12">
                <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">
                  No Knowledge Graph Yet
                </h3>
                <p className="text-muted-foreground mb-6">
                  Start by extracting knowledge from your journal entries to build your personal graph.
                </p>
                <div className="max-w-md mx-auto">
                  <KnowledgeGraphSync />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
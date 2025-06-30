import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Brain, Network, Lightbulb, Play, MoreHorizontal, ArrowLeft } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiRequest } from "@/lib/queryClient";
import KnowledgeGraphViz from "@/components/knowledge-graph-viz";

export default function KnowledgeGraph() {
  const [extractionStatus, setExtractionStatus] = useState<string>("");
  const queryClient = useQueryClient();

  const { data: knowledgeGraph, isLoading: graphLoading, error: graphError } = useQuery({
    queryKey: ["/api/knowledge-graph"],
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
    retry: 1,
    refetchOnWindowFocus: false, // Don't refetch on focus
  });

  const { data: personalInsights, isLoading: insightsLoading, error: insightsError } = useQuery({
    queryKey: ["/api/personal-insights"],
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: !graphLoading, // Only fetch insights after graph loads
  });

  const extractKnowledgeMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/extract-knowledge", {});
    },
    onSuccess: (data: any) => {
      setExtractionStatus(`Knowledge extraction complete! Processed ${data.processedEntries || 0} entries.`);
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-graph"] });
      queryClient.invalidateQueries({ queryKey: ["/api/personal-insights"] });
    },
    onError: () => {
      setExtractionStatus("Error extracting knowledge. Please try again.");
    }
  });

  if (graphLoading || insightsLoading) {
    return (
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-neutral-800/20 sticky top-0 z-50 bg-background/95 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-6">
            <div className="flex justify-between items-center h-14">
              <div className="flex items-center space-x-3">
                <Link 
                  href="/journal" 
                  className="text-muted-foreground hover:text-foreground transition-colors group"
                >
                  <ArrowLeft className="h-4 w-4 group-hover:transform group-hover:-translate-x-1 transition-transform" />
                </Link>
                <Link href="/journal">
                  <button className="text-2xl font-light text-foreground tracking-wide hover:text-foreground/80 transition-colors">
                    मनन
                  </button>
                </Link>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                    <MoreHorizontal className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem>
                    <Link href="/journals" className="w-full">
                      Journals
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Link href="/insights" className="w-full">
                      Insights
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Link href="/knowledge-graph" className="w-full">
                      Knowledge Graph
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Loading knowledge graph...</span>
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
      {/* Header */}
      <header className="border-b border-neutral-800/20 sticky top-0 z-50 bg-background/95 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-6">
          <div className="flex justify-between items-center h-14">
            <div className="flex items-center space-x-3">
              <Link 
                href="/journal" 
                className="text-muted-foreground hover:text-foreground transition-colors group"
              >
                <ArrowLeft className="h-4 w-4 group-hover:transform group-hover:-translate-x-1 transition-transform" />
              </Link>
              <Link href="/journal">
                <button className="text-2xl font-light text-foreground tracking-wide hover:text-foreground/80 transition-colors">
                  मनन
                </button>
              </Link>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                  <MoreHorizontal className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem>
                  <Link href="/journals" className="w-full">
                    Journals
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/insights" className="w-full">
                    Insights
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/knowledge-graph" className="w-full">
                    Knowledge Graph
                </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="space-y-8">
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

          {/* Action Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-5 w-5 text-purple-400" />
                Knowledge Extraction
              </CardTitle>
              <CardDescription>
                Extract structured knowledge from your journal entries to build your personal graph
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={() => extractKnowledgeMutation.mutate()}
                disabled={extractKnowledgeMutation.isPending}
                className="w-full"
              >
                {extractKnowledgeMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Extracting Knowledge...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Extract Knowledge from Journals
                  </>
                )}
              </Button>
              
              {extractionStatus && (
                <Alert>
                  <AlertDescription>
                    {extractionStatus}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Visual Knowledge Graph */}
          {nodes.length > 0 && relationships.length > 0 && (
            <KnowledgeGraphViz nodes={nodes} relationships={relationships} />
          )}

          {/* Personal Insights */}
          {insights && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-yellow-400" />
                  Personal Insights
                </CardTitle>
                <CardDescription>
                  AI-generated insights based on your knowledge patterns
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="prose prose-invert max-w-none">
                    <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                      {insights.insights}
                    </p>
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
                  Knowledge Nodes
                </CardTitle>
                <CardDescription>
                  Key concepts, values, and patterns extracted from your journals
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {nodes.slice(0, 12).map((node: any) => (
                    <div key={node.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary" className="text-xs">
                          {node.type}
                        </Badge>
                        {node.reinforcementCount > 1 && (
                          <span className="text-xs text-muted-foreground">
                            ×{node.reinforcementCount}
                          </span>
                        )}
                      </div>
                      <h4 className="font-medium text-foreground">{node.label}</h4>
                      {node.description && (
                        <p className="text-sm text-muted-foreground">
                          {node.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                {nodes.length > 12 && (
                  <p className="text-center text-muted-foreground mt-4">
                    And {nodes.length - 12} more nodes...
                  </p>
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
                <Button 
                  onClick={() => extractKnowledgeMutation.mutate()}
                  disabled={extractKnowledgeMutation.isPending}
                >
                  <Play className="h-4 w-4 mr-2" />
                  Begin Knowledge Extraction
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
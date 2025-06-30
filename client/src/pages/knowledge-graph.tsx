import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Brain, Network, Lightbulb, Play } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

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
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-white" />
            <span className="ml-2 text-white">Loading knowledge graph...</span>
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
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-white flex items-center justify-center gap-3">
            <Brain className="h-10 w-10 text-purple-400" />
            Personal Knowledge Graph
          </h1>
          <p className="text-white/70 text-lg">
            AI-extracted insights and patterns from your journal entries
          </p>
        </div>

        {/* Action Card */}
        <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white">Knowledge Extraction</CardTitle>
            <CardDescription className="text-white/60">
              Extract structured knowledge from your journal entries to build your personal graph
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={() => extractKnowledgeMutation.mutate()}
              disabled={extractKnowledgeMutation.isPending}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {extractKnowledgeMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Play className="h-4 w-4 mr-2" />
              )}
              Extract Knowledge from Journal Entries
            </Button>
            
            {extractionStatus && (
              <Alert className="bg-green-100 border-green-300 text-green-800">
                <Lightbulb className="h-4 w-4" />
                <AlertDescription>{extractionStatus}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{nodes.length}</div>
              <div className="text-white/60 text-sm">Knowledge Nodes</div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{relationships.length}</div>
              <div className="text-white/60 text-sm">Relationships</div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{insights?.nodeCount || 0}</div>
              <div className="text-white/60 text-sm">Total Insights</div>
            </CardContent>
          </Card>
        </div>

        {/* Knowledge Nodes */}
        {nodes.length > 0 && (
          <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white">Knowledge Nodes</CardTitle>
              <CardDescription className="text-white/60">
                Key concepts extracted from your journal
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {nodes.slice(0, 10).map((node: any, index: number) => (
                  <div key={index} className="p-3 bg-white/5 rounded-lg border border-white/10">
                    <div className="flex items-center justify-between mb-2">
                      <Badge className="bg-purple-100 text-purple-800">
                        {node.type}
                      </Badge>
                      <span className="text-white/60 text-xs">
                        {Math.round((node.confidence || 0) * 100)}%
                      </span>
                    </div>
                    <h4 className="text-white font-medium">{node.label}</h4>
                    {node.description && (
                      <p className="text-white/70 text-sm mt-1">{node.description}</p>
                    )}
                  </div>
                ))}
              </div>
              {nodes.length > 10 && (
                <p className="text-white/60 text-center mt-4">
                  ...and {nodes.length - 10} more nodes
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Personal Insights */}
        {insights?.insights && (
          <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-yellow-400" />
                Personal Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-invert max-w-none">
                <p className="text-white/80 leading-relaxed whitespace-pre-wrap">
                  {insights.insights}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {nodes.length === 0 && (
          <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
            <CardContent className="p-8 text-center">
              <Network className="h-12 w-12 text-white/40 mx-auto mb-4" />
              <h3 className="text-white text-lg font-medium mb-2">No Knowledge Graph Yet</h3>
              <p className="text-white/60 mb-4">
                Start by extracting knowledge from your existing journal entries
              </p>
              <Button 
                onClick={() => extractKnowledgeMutation.mutate()}
                disabled={extractKnowledgeMutation.isPending}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                Begin Knowledge Extraction
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
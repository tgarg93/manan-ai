import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Brain, Network, Lightbulb, Play, Users, Target, Heart, Zap } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface KnowledgeNode {
  id: number;
  userId: number;
  type: string;
  label: string;
  description?: string;
  confidence: number;
  isExplicit: boolean;
  metadata?: string;
  createdAt: string;
  updatedAt: string;
}

interface KnowledgeRelationship {
  id: number;
  userId: number;
  fromNodeId: number;
  toNodeId: number;
  type: string;
  strength: number;
  confidence: number;
  evidence?: string;
  createdAt: string;
  updatedAt: string;
}

interface KnowledgeGraph {
  nodes: KnowledgeNode[];
  relationships: KnowledgeRelationship[];
}

interface PersonalInsights {
  insights: string;
  nodeCount: number;
  relationshipCount: number;
  topNodeTypes: [string, number][];
}

const nodeTypeIcons: Record<string, any> = {
  VALUE: Heart,
  GOAL: Target,
  FEAR: Zap,
  DESIRE: Lightbulb,
  HABIT: Users,
  ROLE: Users,
  EVENT: Network,
  FEELING: Heart,
  PERSON: Users,
  CONTEXT: Brain
};

const nodeTypeColors: Record<string, string> = {
  VALUE: "bg-blue-100 text-blue-800 border-blue-300",
  GOAL: "bg-green-100 text-green-800 border-green-300",
  FEAR: "bg-red-100 text-red-800 border-red-300",
  DESIRE: "bg-yellow-100 text-yellow-800 border-yellow-300",
  HABIT: "bg-purple-100 text-purple-800 border-purple-300",
  ROLE: "bg-indigo-100 text-indigo-800 border-indigo-300",
  EVENT: "bg-orange-100 text-orange-800 border-orange-300",
  FEELING: "bg-pink-100 text-pink-800 border-pink-300",
  PERSON: "bg-teal-100 text-teal-800 border-teal-300",
  CONTEXT: "bg-gray-100 text-gray-800 border-gray-300"
};

export default function KnowledgeGraph() {
  const [selectedNodeType, setSelectedNodeType] = useState<string>("all");
  const queryClient = useQueryClient();

  const { data: knowledgeGraph, isLoading: graphLoading } = useQuery({
    queryKey: ["/api/knowledge-graph"],
  });

  const { data: personalInsights, isLoading: insightsLoading } = useQuery({
    queryKey: ["/api/personal-insights"],
  });

  const extractKnowledgeMutation = useMutation({
    mutationFn: async () => {
      return apiRequest({
        method: "POST",
        url: "/api/extract-knowledge",
        body: {},
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-graph"] });
      queryClient.invalidateQueries({ queryKey: ["/api/personal-insights"] });
    },
  });

  const filteredNodes = selectedNodeType === "all" 
    ? knowledgeGraph?.nodes || []
    : knowledgeGraph?.nodes.filter(node => node.type === selectedNodeType) || [];

  const getRelatedNodes = (nodeId: number) => {
    if (!knowledgeGraph) return [];
    
    const relatedIds = new Set<number>();
    knowledgeGraph.relationships.forEach(rel => {
      if (rel.fromNodeId === nodeId) relatedIds.add(rel.toNodeId);
      if (rel.toNodeId === nodeId) relatedIds.add(rel.fromNodeId);
    });
    
    return knowledgeGraph.nodes.filter(node => relatedIds.has(node.id));
  };

  const getNodeRelationships = (nodeId: number) => {
    if (!knowledgeGraph) return [];
    return knowledgeGraph.relationships.filter(rel => 
      rel.fromNodeId === nodeId || rel.toNodeId === nodeId
    );
  };

  if (graphLoading || insightsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-white" />
            <span className="ml-2 text-white">Loading your knowledge graph...</span>
          </div>
        </div>
      </div>
    );
  }

  const nodes = knowledgeGraph?.nodes || [];
  const relationships = knowledgeGraph?.relationships || [];
  const nodeTypes = Array.from(new Set(nodes.map(n => n.type)));

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-white flex items-center justify-center gap-3">
            <Brain className="h-10 w-10 text-purple-400" />
            Personal Knowledge Graph
          </h1>
          <p className="text-white/70 text-lg max-w-2xl mx-auto">
            Your AI-extracted insights, patterns, and connections from journal entries
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
              <div className="text-2xl font-bold text-white">{nodeTypes.length}</div>
              <div className="text-white/60 text-sm">Node Types</div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <Button 
                onClick={() => extractKnowledgeMutation.mutate()}
                disabled={extractKnowledgeMutation.isPending}
                className="bg-purple-600 hover:bg-purple-700 text-white w-full"
              >
                {extractKnowledgeMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                <span className="ml-2">Extract Knowledge</span>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="nodes" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white/10 backdrop-blur-sm">
            <TabsTrigger value="nodes" className="text-white data-[state=active]:bg-white/20">
              Knowledge Nodes
            </TabsTrigger>
            <TabsTrigger value="relationships" className="text-white data-[state=active]:bg-white/20">
              Relationships
            </TabsTrigger>
            <TabsTrigger value="insights" className="text-white data-[state=active]:bg-white/20">
              Personal Insights
            </TabsTrigger>
          </TabsList>

          <TabsContent value="nodes" className="space-y-4">
            {/* Node Type Filter */}
            <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-white">Filter by Type</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={selectedNodeType === "all" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedNodeType("all")}
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                  >
                    All ({nodes.length})
                  </Button>
                  {nodeTypes.map(type => {
                    const count = nodes.filter(n => n.type === type).length;
                    const IconComponent = nodeTypeIcons[type] || Network;
                    return (
                      <Button
                        key={type}
                        variant={selectedNodeType === type ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedNodeType(type)}
                        className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                      >
                        <IconComponent className="h-3 w-3 mr-1" />
                        {type} ({count})
                      </Button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Nodes Grid */}
            {filteredNodes.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredNodes.map(node => {
                  const IconComponent = nodeTypeIcons[node.type] || Network;
                  const relatedNodes = getRelatedNodes(node.id);
                  const nodeRelationships = getNodeRelationships(node.id);
                  
                  return (
                    <Card key={node.id} className="bg-white/5 border-white/20 backdrop-blur-sm hover:bg-white/10 transition-colors">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <IconComponent className="h-5 w-5 text-purple-400" />
                            <Badge className={nodeTypeColors[node.type] || nodeTypeColors.CONTEXT}>
                              {node.type}
                            </Badge>
                          </div>
                          <Badge variant="outline" className="text-white/60 border-white/20">
                            {Math.round(node.confidence * 100)}%
                          </Badge>
                        </div>
                        <CardTitle className="text-white text-lg">{node.label}</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {node.description && (
                          <p className="text-white/70 text-sm">{node.description}</p>
                        )}
                        
                        <div className="space-y-2">
                          <div className="text-white/60 text-xs">
                            Connections: {nodeRelationships.length}
                          </div>
                          
                          {relatedNodes.length > 0 && (
                            <div className="space-y-1">
                              <div className="text-white/60 text-xs">Related to:</div>
                              <div className="flex flex-wrap gap-1">
                                {relatedNodes.slice(0, 3).map(relatedNode => (
                                  <Badge key={relatedNode.id} variant="outline" className="text-xs text-white/50 border-white/20">
                                    {relatedNode.label}
                                  </Badge>
                                ))}
                                {relatedNodes.length > 3 && (
                                  <Badge variant="outline" className="text-xs text-white/50 border-white/20">
                                    +{relatedNodes.length - 3} more
                                  </Badge>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
                <CardContent className="p-8 text-center">
                  <Network className="h-12 w-12 text-white/40 mx-auto mb-4" />
                  <h3 className="text-white text-lg font-medium mb-2">No nodes found</h3>
                  <p className="text-white/60 mb-4">
                    {selectedNodeType === "all" 
                      ? "Start journaling to build your knowledge graph"
                      : `No ${selectedNodeType} nodes found`
                    }
                  </p>
                  <Button 
                    onClick={() => extractKnowledgeMutation.mutate()}
                    disabled={extractKnowledgeMutation.isPending}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Extract Knowledge from Entries
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="relationships" className="space-y-4">
            {relationships.length > 0 ? (
              <div className="space-y-3">
                {relationships.map(rel => {
                  const fromNode = nodes.find(n => n.id === rel.fromNodeId);
                  const toNode = nodes.find(n => n.id === rel.toNodeId);
                  
                  if (!fromNode || !toNode) return null;
                  
                  return (
                    <Card key={rel.id} className="bg-white/5 border-white/20 backdrop-blur-sm">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge className={nodeTypeColors[fromNode.type]}>
                              {fromNode.label}
                            </Badge>
                            <span className="text-white/60 text-sm">{rel.type.replace('_', ' ')}</span>
                            <Badge className={nodeTypeColors[toNode.type]}>
                              {toNode.label}
                            </Badge>
                          </div>
                          <div className="flex gap-2">
                            <Badge variant="outline" className="text-white/60 border-white/20">
                              Strength: {Math.round(rel.strength * 100)}%
                            </Badge>
                            <Badge variant="outline" className="text-white/60 border-white/20">
                              Confidence: {Math.round(rel.confidence * 100)}%
                            </Badge>
                          </div>
                        </div>
                        {rel.evidence && (
                          <p className="text-white/70 text-sm italic">"{rel.evidence}"</p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
                <CardContent className="p-8 text-center">
                  <Network className="h-12 w-12 text-white/40 mx-auto mb-4" />
                  <h3 className="text-white text-lg font-medium mb-2">No relationships found</h3>
                  <p className="text-white/60 mb-4">
                    Relationships will appear as you journal more and knowledge is extracted
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="insights" className="space-y-4">
            {personalInsights && personalInsights.nodeCount > 0 ? (
              <div className="space-y-4">
                <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Lightbulb className="h-5 w-5 text-yellow-400" />
                      Personal Insights
                    </CardTitle>
                    <CardDescription className="text-white/60">
                      AI-generated insights based on your knowledge graph
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-invert max-w-none">
                      <p className="text-white/80 leading-relaxed whitespace-pre-wrap">
                        {personalInsights.insights}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-white">Knowledge Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {personalInsights.topNodeTypes.map(([type, count]) => {
                        const IconComponent = nodeTypeIcons[type] || Network;
                        const percentage = Math.round((count / personalInsights.nodeCount) * 100);
                        
                        return (
                          <div key={type} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <IconComponent className="h-4 w-4 text-purple-400" />
                              <span className="text-white">{type}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-20 bg-white/20 rounded-full h-2">
                                <div 
                                  className="bg-purple-400 h-2 rounded-full" 
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                              <span className="text-white/60 text-sm w-12 text-right">
                                {count} ({percentage}%)
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card className="bg-white/5 border-white/20 backdrop-blur-sm">
                <CardContent className="p-8 text-center">
                  <Lightbulb className="h-12 w-12 text-white/40 mx-auto mb-4" />
                  <h3 className="text-white text-lg font-medium mb-2">No insights available</h3>
                  <p className="text-white/60 mb-4">
                    Create journal entries and extract knowledge to generate personal insights
                  </p>
                  <Button 
                    onClick={() => extractKnowledgeMutation.mutate()}
                    disabled={extractKnowledgeMutation.isPending}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Extract Knowledge from Entries
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {extractKnowledgeMutation.isSuccess && (
          <Alert className="bg-green-100 border-green-300 text-green-800">
            <Lightbulb className="h-4 w-4" />
            <AlertDescription>
              Knowledge extraction completed successfully! Your graph has been updated with new insights.
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}
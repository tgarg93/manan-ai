import { useRef, useEffect, useState } from "react";
import ForceGraph2D from "react-force-graph-2d";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut, RotateCcw, Maximize2 } from "lucide-react";

interface KnowledgeNode {
  id: number;
  type: string;
  label: string;
  description?: string;
  confidence: number;
  reinforcementCount: number;
}

interface KnowledgeRelationship {
  id: number;
  fromNodeId: number;
  toNodeId: number;
  type: string;
  strength: number;
  confidence: number;
}

interface KnowledgeGraphVizProps {
  nodes: KnowledgeNode[];
  relationships: KnowledgeRelationship[];
}

const NODE_COLORS = {
  VALUE: "#8b5cf6", // Purple
  GOAL: "#10b981", // Green
  FEAR: "#ef4444", // Red
  DESIRE: "#f59e0b", // Orange
  HABIT: "#3b82f6", // Blue
  ROLE: "#ec4899", // Pink
  EVENT: "#84cc16", // Lime
  FEELING: "#06b6d4", // Cyan
  PERSON: "#f97316", // Orange
  CONTEXT: "#6b7280", // Gray
};

const RELATIONSHIP_COLORS = {
  supports: "#10b981",
  conflicts_with: "#ef4444",
  linked_to: "#6b7280",
  derived_from: "#8b5cf6",
  triggered_by: "#f59e0b",
  evolved_from: "#06b6d4",
  associated_with: "#84cc16",
};

export default function KnowledgeGraphViz({ nodes, relationships }: KnowledgeGraphVizProps) {
  const fgRef = useRef<any>();
  const [selectedNode, setSelectedNode] = useState<KnowledgeNode | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  
  // Transform data for react-force-graph
  const graphData = {
    nodes: nodes.map(node => ({
      id: node.id.toString(),
      name: node.label,
      type: node.type,
      description: node.description,
      confidence: node.confidence,
      reinforcementCount: node.reinforcementCount,
      color: NODE_COLORS[node.type as keyof typeof NODE_COLORS] || "#6b7280",
      size: Math.max(8, Math.min(20, (node.reinforcementCount || 1) * 4 + node.confidence * 8)),
      originalNode: node
    })),
    links: relationships.map(rel => ({
      source: rel.fromNodeId.toString(),
      target: rel.toNodeId.toString(),
      type: rel.type,
      strength: rel.strength,
      confidence: rel.confidence,
      color: RELATIONSHIP_COLORS[rel.type as keyof typeof RELATIONSHIP_COLORS] || "#6b7280",
      width: Math.max(1, rel.strength * 3),
    }))
  };

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      const container = document.getElementById('graph-container');
      if (container) {
        setDimensions({
          width: container.clientWidth,
          height: Math.max(500, window.innerHeight * 0.6)
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleNodeClick = (node: any) => {
    setSelectedNode(node.originalNode);
    // Focus on the clicked node
    if (fgRef.current) {
      fgRef.current.centerAt(node.x, node.y, 1000);
      fgRef.current.zoom(1.5, 1000);
    }
  };

  const handleZoomIn = () => {
    if (fgRef.current) {
      const currentZoom = fgRef.current.zoom();
      fgRef.current.zoom(currentZoom * 1.5, 500);
    }
  };

  const handleZoomOut = () => {
    if (fgRef.current) {
      const currentZoom = fgRef.current.zoom();
      fgRef.current.zoom(currentZoom * 0.7, 500);
    }
  };

  const handleReset = () => {
    if (fgRef.current) {
      fgRef.current.zoomToFit(1000, 50);
    }
    setSelectedNode(null);
  };

  const handleFitToScreen = () => {
    if (fgRef.current) {
      fgRef.current.zoomToFit(1000, 50);
    }
  };

  if (nodes.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <div className="text-muted-foreground">
            No nodes available to visualize. Extract knowledge from your journal entries first.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                Knowledge Graph Visualization
              </CardTitle>
              <CardDescription>
                Interactive visualization of your personal knowledge network
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleZoomIn}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={handleZoomOut}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={handleFitToScreen}>
                <Maximize2 className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div id="graph-container" className="relative bg-gray-950 rounded-lg border overflow-hidden">
            <ForceGraph2D
              ref={fgRef}
              graphData={graphData}
              width={dimensions.width}
              height={dimensions.height}
              backgroundColor="#030712"
              nodeCanvasObject={(node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
                const label = node.name;
                const fontSize = Math.max(12, Math.min(16, 20 / globalScale));
                const nodeRadius = node.size || 8;
                
                // Draw node circle
                ctx.beginPath();
                ctx.arc(node.x, node.y, nodeRadius, 0, 2 * Math.PI, false);
                ctx.fillStyle = node.color;
                ctx.fill();
                
                // Draw border
                ctx.beginPath();
                ctx.arc(node.x, node.y, nodeRadius, 0, 2 * Math.PI, false);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();
                
                // Draw reinforcement indicator
                if (node.reinforcementCount > 1) {
                  ctx.beginPath();
                  ctx.arc(node.x + nodeRadius - 3, node.y - nodeRadius + 3, 4, 0, 2 * Math.PI, false);
                  ctx.fillStyle = '#fbbf24';
                  ctx.fill();
                  ctx.strokeStyle = '#ffffff';
                  ctx.lineWidth = 1;
                  ctx.stroke();
                  
                  // Add count text
                  ctx.font = `bold ${Math.max(8, 10 / globalScale)}px Sans-Serif`;
                  ctx.fillStyle = '#000000';
                  ctx.textAlign = 'center';
                  ctx.fillText(node.reinforcementCount.toString(), node.x + nodeRadius - 3, node.y - nodeRadius + 6);
                }
                
                // Only draw label if zoom level is sufficient
                if (globalScale > 0.8) {
                  // Draw text background for better readability
                  ctx.font = `bold ${fontSize}px Sans-Serif`;
                  const textWidth = ctx.measureText(label).width;
                  const textHeight = fontSize;
                  const padding = 4;
                  const textY = node.y + nodeRadius + textHeight + 8;
                  
                  // Background rectangle
                  ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
                  ctx.fillRect(
                    node.x - textWidth / 2 - padding,
                    textY - textHeight - padding / 2,
                    textWidth + padding * 2,
                    textHeight + padding
                  );
                  
                  // Border for text background
                  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                  ctx.lineWidth = 1;
                  ctx.strokeRect(
                    node.x - textWidth / 2 - padding,
                    textY - textHeight - padding / 2,
                    textWidth + padding * 2,
                    textHeight + padding
                  );
                  
                  // Draw label text
                  ctx.fillStyle = '#ffffff';
                  ctx.textAlign = 'center';
                  ctx.fillText(label, node.x, textY);
                }
              }}
              linkCanvasObject={(link: any, ctx: CanvasRenderingContext2D) => {
                const start = link.source;
                const end = link.target;
                
                if (typeof start !== 'object' || typeof end !== 'object') return;
                
                // Draw link
                ctx.beginPath();
                ctx.moveTo(start.x, start.y);
                ctx.lineTo(end.x, end.y);
                ctx.strokeStyle = link.color || '#6b7280';
                ctx.lineWidth = link.width || 1;
                ctx.globalAlpha = 0.6;
                ctx.stroke();
                ctx.globalAlpha = 1;
                
                // Draw arrow
                const angle = Math.atan2(end.y - start.y, end.x - start.x);
                const arrowLength = 8;
                const arrowAngle = Math.PI / 6;
                
                // Calculate arrow position (near the target node)
                const nodeRadius = end.size || 8;
                const arrowX = end.x - Math.cos(angle) * (nodeRadius + 5);
                const arrowY = end.y - Math.sin(angle) * (nodeRadius + 5);
                
                ctx.beginPath();
                ctx.moveTo(arrowX, arrowY);
                ctx.lineTo(
                  arrowX - arrowLength * Math.cos(angle - arrowAngle),
                  arrowY - arrowLength * Math.sin(angle - arrowAngle)
                );
                ctx.moveTo(arrowX, arrowY);
                ctx.lineTo(
                  arrowX - arrowLength * Math.cos(angle + arrowAngle),
                  arrowY - arrowLength * Math.sin(angle + arrowAngle)
                );
                ctx.strokeStyle = link.color || '#6b7280';
                ctx.lineWidth = 2;
                ctx.stroke();
              }}
              onNodeClick={handleNodeClick}
              nodePointerAreaPaint={(node: any, color: string, ctx: CanvasRenderingContext2D) => {
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(node.x, node.y, node.size || 8, 0, 2 * Math.PI, false);
                ctx.fill();
              }}
              cooldownTicks={200}
              d3AlphaDecay={0.01}
              d3VelocityDecay={0.4}
            />
          </div>
        </CardContent>
      </Card>

      {/* Node Type Legend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Node Types</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {Object.entries(NODE_COLORS).map(([type, color]) => (
              <div key={type} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full border border-white/20" 
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs text-muted-foreground">{type}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Selected Node Details */}
      {selectedNode && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <div 
                  className="w-4 h-4 rounded-full border border-white/20" 
                  style={{ backgroundColor: NODE_COLORS[selectedNode.type as keyof typeof NODE_COLORS] }}
                />
                {selectedNode.label}
              </CardTitle>
              <Badge variant="secondary">{selectedNode.type}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {selectedNode.description && (
              <p className="text-sm text-muted-foreground">{selectedNode.description}</p>
            )}
            <div className="flex gap-4 text-xs text-muted-foreground">
              <span>Confidence: {Math.round(selectedNode.confidence * 100)}%</span>
              <span>Reinforcements: {selectedNode.reinforcementCount}</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
import { motion } from "framer-motion";
import { Brain, ArrowRight, Target, Heart, Shield, User, Zap, Star } from "lucide-react";

interface KnowledgeNode {
  type: 'GOAL' | 'FEAR' | 'VALUE' | 'HABIT' | 'FEELING' | 'ROLE' | 'DESIRE';
  label: string;
  description: string;
  confidence: number;
  source: string;
}

interface KnowledgeRelationship {
  fromNode: string;
  toNode: string;
  type: 'supports' | 'conflicts_with' | 'linked_to' | 'derived_from' | 'triggered_by';
  strength: number;
  confidence: number;
  description: string;
}

interface KnowledgeGraphVisualizationProps {
  nodes: KnowledgeNode[];
  relationships: KnowledgeRelationship[];
  summary?: string;
  insights?: string[];
  title?: string;
  width?: number;
  height?: number;
  showLabels?: boolean;
  simplified?: boolean;
}

const nodeIcons = {
  GOAL: Target,
  FEAR: Shield,
  VALUE: Heart,
  HABIT: Zap,
  FEELING: Star,
  ROLE: User,
  DESIRE: Target
};

const nodeColors = {
  GOAL: 'bg-blue-500/20 border-blue-500/50 text-blue-400',
  FEAR: 'bg-red-500/20 border-red-500/50 text-red-400',
  VALUE: 'bg-purple-500/20 border-purple-500/50 text-purple-400',
  HABIT: 'bg-green-500/20 border-green-500/50 text-green-400',
  FEELING: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400',
  ROLE: 'bg-indigo-500/20 border-indigo-500/50 text-indigo-400',
  DESIRE: 'bg-pink-500/20 border-pink-500/50 text-pink-400'
};

const relationshipColors = {
  supports: 'text-green-400',
  conflicts_with: 'text-red-400',
  linked_to: 'text-blue-400',
  derived_from: 'text-purple-400',
  triggered_by: 'text-orange-400'
};

export default function KnowledgeGraphVisualization({ 
  nodes, 
  relationships, 
  summary, 
  insights, 
  title,
  width = 400,
  height = 300,
  showLabels = true,
  simplified = false
}: KnowledgeGraphVisualizationProps) {
  // For simplified version, render a compact visualization
  if (simplified) {
    return (
      <div className="flex flex-col items-center p-4" style={{ width, height }}>
        {/* Simple node network visualization */}
        <div className="relative flex-1 w-full flex items-center justify-center">
          <div className="grid grid-cols-3 gap-2 max-w-[250px]">
            {nodes.slice(0, 6).map((node, index) => {
              const Icon = nodeIcons[node.type];
              return (
                <motion.div
                  key={node.label}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.3 }}
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${nodeColors[node.type]}`}
                >
                  <Icon className="w-3 h-3" />
                </motion.div>
              );
            })}
          </div>
        </div>
        
        {/* Simple connection lines */}
        <div className="text-center mt-2">
          <p className="text-xs text-muted-foreground">
            {relationships.length > 0 && `${relationships.length} connections mapped`}
          </p>
        </div>
      </div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="bg-gray-900/50 backdrop-blur rounded-lg p-6 border border-gray-700/50"
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-full bg-purple-600/20 flex items-center justify-center">
          <Brain className="w-4 h-4 text-purple-400" />
        </div>
        <h3 className="text-lg font-semibold text-white">{title}</h3>
      </div>

      {/* Summary */}
      <div className="mb-6">
        <p className="text-gray-300 text-sm leading-relaxed">{summary}</p>
      </div>

      {/* Knowledge Nodes */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-400 mb-3">Knowledge Mapped</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {nodes.map((node, index) => {
            const Icon = nodeIcons[node.type];
            return (
              <motion.div
                key={node.label}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1, duration: 0.3 }}
                className={`p-3 rounded-lg border ${nodeColors[node.type]} transition-all duration-200 hover:scale-105`}
              >
                <div className="flex items-start gap-2">
                  <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">{node.label}</div>
                    <div className="text-xs opacity-70 mt-1">{node.type}</div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Relationships */}
      {relationships.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-400 mb-3">Connections</h4>
          <div className="space-y-2">
            {relationships.map((rel, index) => (
              <motion.div
                key={`${rel.fromNode}-${rel.toNode}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: (nodes.length * 0.1) + (index * 0.1), duration: 0.3 }}
                className="flex items-center gap-2 text-xs text-gray-300 bg-gray-800/50 rounded p-2"
              >
                <span className="truncate">{rel.fromNode}</span>
                <ArrowRight className={`w-3 h-3 flex-shrink-0 ${relationshipColors[rel.type]}`} />
                <span className="truncate">{rel.toNode}</span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Key Insights */}
      {insights && insights.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-400 mb-3">Key Insights</h4>
          <div className="space-y-2">
            {insights.map((insight, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ 
                  delay: (nodes.length * 0.1) + (relationships.length * 0.1) + (index * 0.1), 
                  duration: 0.3 
                }}
                className="text-xs text-gray-300 bg-purple-900/20 rounded p-2 border-l-2 border-purple-500/50"
              >
                {insight}
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
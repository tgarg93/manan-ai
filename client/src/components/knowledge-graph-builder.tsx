import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, Zap, Sparkles, Loader2 } from "lucide-react";
import { useLocation } from "wouter";

interface KnowledgeGraphBuilderProps {
  userData: any;
  onComplete: () => void;
}

export default function KnowledgeGraphBuilder({ userData, onComplete }: KnowledgeGraphBuilderProps) {
  const [stage, setStage] = useState(0);
  const [nodes, setNodes] = useState<Array<{ id: number; label: string; x: number; y: number; opacity: number }>>([]);
  const [connections, setConnections] = useState<Array<{ from: number; to: number; opacity: number }>>([]);
  const [, setLocation] = useLocation();

  const stages = [
    "Creating your first journal entry...",
    "Analyzing your responses...",
    "Extracting key insights...", 
    "Mapping relationships...",
    "Building neural pathways...",
    "Finalizing your knowledge graph..."
  ];

  useEffect(() => {
    let stageTimer: NodeJS.Timeout;
    let nodeTimer: NodeJS.Timeout;
    let opacityTimer: NodeJS.Timeout;
    let connectionTimer: NodeJS.Timeout;
    let connectionInterval: NodeJS.Timeout;
    let connectionOpacityTimer: NodeJS.Timeout;
    let finalRedirectTimer: NodeJS.Timeout;

    // Stage progression
    stageTimer = setInterval(() => {
      setStage(prev => {
        if (prev < stages.length - 1) {
          return prev + 1;
        } else {
          // Clear all timers before final redirect
          clearInterval(stageTimer);
          clearInterval(nodeTimer);
          clearInterval(opacityTimer);
          clearInterval(connectionInterval);
          clearInterval(connectionOpacityTimer);
          
          finalRedirectTimer = setTimeout(() => {
            setLocation('/knowledge-graph?onboarding=complete');
          }, 2000); // Shorter delay
          
          return prev;
        }
      });
    }, 2000); // Faster progression

    // Create all nodes at once after a short delay
    setTimeout(() => {
      const allNodes = [];
      for (let i = 0; i < 12; i++) {
        const angle = (i * 2 * Math.PI) / 12;
        const radius = 120;
        const x = 200 + radius * Math.cos(angle);
        const y = 200 + radius * Math.sin(angle);
        
        allNodes.push({
          id: i,
          label: ['Values', 'Goals', 'Challenges', 'Focus', 'Motivation', 'Relationships', 'Growth', 'Dreams', 'Fears', 'Strengths', 'Habits', 'Desires'][i] || 'Insight',
          x,
          y,
          opacity: 0
        });
      }
      setNodes(allNodes);

      // Fade in nodes gradually
      opacityTimer = setInterval(() => {
        setNodes(prev => prev.map(node => ({ ...node, opacity: Math.min(1, node.opacity + 0.15) })));
      }, 200);

      // Create connections after nodes appear
      setTimeout(() => {
        const connections = [
          { from: 0, to: 1, opacity: 0 },
          { from: 1, to: 2, opacity: 0 },
          { from: 2, to: 3, opacity: 0 },
          { from: 3, to: 4, opacity: 0 },
          { from: 0, to: 5, opacity: 0 },
          { from: 5, to: 6, opacity: 0 }
        ];
        setConnections(connections);

        // Fade in connections
        connectionOpacityTimer = setInterval(() => {
          setConnections(prev => prev.map(conn => ({ ...conn, opacity: Math.min(0.6, conn.opacity + 0.1) })));
        }, 300);
      }, 1000);
    }, 1000);

    return () => {
      clearInterval(stageTimer);
      clearInterval(nodeTimer);
      clearInterval(opacityTimer);
      clearTimeout(connectionTimer);
      clearInterval(connectionInterval);
      clearInterval(connectionOpacityTimer);
      clearTimeout(finalRedirectTimer);
    };
  }, [setLocation]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="text-center max-w-2xl">
        {/* Main brain animation */}
        <div className="relative mb-12">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1 }}
            className="relative w-[400px] h-[400px] mx-auto"
          >
            {/* Background brain glow */}
            <motion.div
              animate={{ 
                opacity: [0.3, 0.6, 0.3],
                scale: [1, 1.05, 1]
              }}
              transition={{ 
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-blue-500/20 rounded-full blur-xl"
            />
            
            {/* Central brain icon */}
            <motion.div
              animate={{ 
                rotate: [0, 360],
                scale: [1, 1.1, 1]
              }}
              transition={{ 
                rotate: { duration: 20, repeat: Infinity, ease: "linear" },
                scale: { duration: 2, repeat: Infinity, ease: "easeInOut" }
              }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <Brain className="h-20 w-20 text-purple-400" />
            </motion.div>

            {/* Neural network nodes */}
            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 400">
              {/* Connections */}
              {connections.map((conn, index) => {
                const fromNode = nodes[conn.from];
                const toNode = nodes[conn.to];
                if (!fromNode || !toNode) return null;
                
                return (
                  <motion.line
                    key={index}
                    x1={fromNode.x}
                    y1={fromNode.y}
                    x2={toNode.x}
                    y2={toNode.y}
                    stroke="url(#connectionGradient)"
                    strokeWidth="2"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: conn.opacity }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                  />
                );
              })}
              
              {/* Gradient definition */}
              <defs>
                <linearGradient id="connectionGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.6" />
                </linearGradient>
              </defs>
            </svg>

            {/* Nodes */}
            {nodes.map((node) => (
              <motion.div
                key={node.id}
                className="absolute"
                style={{
                  left: node.x - 25,
                  top: node.y - 25,
                  opacity: node.opacity
                }}
                initial={{ scale: 0 }}
                animate={{ scale: node.opacity > 0 ? 1 : 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
              >
                <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center shadow-lg">
                  <motion.div
                    animate={{ 
                      scale: [1, 1.2, 1],
                      opacity: [0.8, 1, 0.8]
                    }}
                    transition={{ 
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: node.id * 0.1
                    }}
                  >
                    <Zap className="h-5 w-5 text-white" />
                  </motion.div>
                </div>
                <motion.div 
                  className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-xs text-center text-muted-foreground whitespace-nowrap bg-background/80 backdrop-blur-sm px-2 py-1 rounded"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: node.opacity, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  {node.label}
                </motion.div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Progress text */}
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-center gap-3"
          >
            <Loader2 className="h-6 w-6 animate-spin text-purple-500" />
            <h2 className="text-2xl font-light text-foreground">
              Building Your Knowledge Graph
            </h2>
            <Sparkles className="h-6 w-6 text-blue-500" />
          </motion.div>
          
          <AnimatePresence mode="wait">
            <motion.p
              key={stage}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5 }}
              className="text-lg text-muted-foreground"
            >
              {stages[stage]}
            </motion.p>
          </AnimatePresence>

          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${((stage + 1) / stages.length) * 100}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="h-1 bg-gradient-to-r from-purple-500 to-blue-500 rounded mx-auto max-w-md"
          />
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="text-sm text-muted-foreground max-w-lg mx-auto"
          >
            I'm analyzing your responses to understand your unique patterns, motivations, and connections. 
            This creates a personalized foundation for our conversations ahead.
          </motion.p>
        </div>
      </div>
    </div>
  );
}
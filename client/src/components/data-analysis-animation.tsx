import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Brain, Zap, Network, Sparkles } from "lucide-react";

interface DataAnalysisAnimationProps {
  onComplete: () => void;
}

export default function DataAnalysisAnimation({ onComplete }: DataAnalysisAnimationProps) {
  const [stage, setStage] = useState(0);
  const [connections, setConnections] = useState<Array<{ id: number; x1: number; y1: number; x2: number; y2: number; opacity: number }>>([]);

  const stages = [
    "Analyzing your responses...",
    "Mapping neural pathways...",
    "Building comprehensive understanding...",
    "Integrating insights..."
  ];

  useEffect(() => {
    let stageTimer: NodeJS.Timeout;
    let connectionTimer: NodeJS.Timeout;
    let completeTimer: NodeJS.Timeout;

    // Stage progression every 2 seconds
    stageTimer = setInterval(() => {
      setStage(prev => {
        if (prev < stages.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 2000);

    // Generate neural connections progressively
    const generateConnections = () => {
      const newConnections = [];
      for (let i = 0; i < 15; i++) {
        newConnections.push({
          id: i,
          x1: Math.random() * 300 + 50,
          y1: Math.random() * 300 + 50,
          x2: Math.random() * 300 + 50,
          y2: Math.random() * 300 + 50,
          opacity: 0
        });
      }
      setConnections(newConnections);

      // Fade in connections gradually
      newConnections.forEach((_, index) => {
        setTimeout(() => {
          setConnections(prev => 
            prev.map((conn, i) => 
              i === index ? { ...conn, opacity: Math.random() * 0.7 + 0.3 } : conn
            )
          );
        }, index * 200);
      });
    };

    connectionTimer = setTimeout(generateConnections, 1000);

    // Complete after 8 seconds
    completeTimer = setTimeout(() => {
      onComplete();
    }, 8000);

    return () => {
      clearInterval(stageTimer);
      clearTimeout(connectionTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="text-center max-w-2xl">
        {/* Main brain visualization */}
        <div className="relative mb-12">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1 }}
            className="relative w-[400px] h-[400px] mx-auto"
          >
            {/* Pulsing background glow */}
            <motion.div
              animate={{ 
                opacity: [0.2, 0.8, 0.2],
                scale: [0.9, 1.1, 0.9]
              }}
              transition={{ 
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute inset-0 bg-gradient-to-r from-purple-500/20 via-blue-500/20 to-green-500/20 rounded-full blur-2xl"
            />
            
            {/* Central brain with rotation */}
            <motion.div
              animate={{ 
                rotate: [0, 360],
                scale: [1, 1.05, 1]
              }}
              transition={{ 
                rotate: { duration: 15, repeat: Infinity, ease: "linear" },
                scale: { duration: 3, repeat: Infinity, ease: "easeInOut" }
              }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <Brain className="h-24 w-24 text-purple-400" />
            </motion.div>

            {/* Neural pathway network */}
            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 400">
              {/* Neural nodes */}
              {[...Array(12)].map((_, i) => {
                const angle = (i * 2 * Math.PI) / 12;
                const radius = 140;
                const x = 200 + radius * Math.cos(angle);
                const y = 200 + radius * Math.sin(angle);
                
                return (
                  <motion.circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="6"
                    fill="rgb(139, 92, 246)"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ 
                      scale: [0, 1, 1.2, 1],
                      opacity: [0, 0.8, 1, 0.8]
                    }}
                    transition={{ 
                      delay: i * 0.3,
                      duration: 2,
                      repeat: Infinity,
                      repeatDelay: 3
                    }}
                  />
                );
              })}

              {/* Dynamic connections */}
              {connections.map((conn) => (
                <motion.line
                  key={conn.id}
                  x1={conn.x1}
                  y1={conn.y1}
                  x2={conn.x2}
                  y2={conn.y2}
                  stroke="rgba(139, 92, 246, 0.6)"
                  strokeWidth="2"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ 
                    pathLength: 1,
                    opacity: conn.opacity
                  }}
                  transition={{ 
                    pathLength: { duration: 1.5 },
                    opacity: { duration: 0.5 }
                  }}
                />
              ))}

              {/* Pulsing center connections */}
              {[...Array(8)].map((_, i) => {
                const angle = (i * 2 * Math.PI) / 8;
                const x = 200 + 50 * Math.cos(angle);
                const y = 200 + 50 * Math.sin(angle);
                
                return (
                  <motion.line
                    key={`center-${i}`}
                    x1="200"
                    y1="200"
                    x2={x}
                    y2={y}
                    stroke="rgba(34, 197, 94, 0.8)"
                    strokeWidth="3"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: [0, 1, 0] }}
                    transition={{ 
                      duration: 2,
                      delay: i * 0.2,
                      repeat: Infinity,
                      repeatDelay: 1
                    }}
                  />
                );
              })}
            </svg>

            {/* Floating analysis indicators */}
            <div className="absolute inset-0">
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute"
                  style={{
                    left: `${20 + i * 12}%`,
                    top: `${30 + (i % 2) * 40}%`,
                  }}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ 
                    opacity: [0, 1, 0],
                    scale: [0, 1, 0],
                    y: [-20, 0, 20]
                  }}
                  transition={{ 
                    duration: 3,
                    delay: i * 0.5,
                    repeat: Infinity,
                    repeatDelay: 2
                  }}
                >
                  {i % 3 === 0 ? (
                    <Zap className="h-4 w-4 text-yellow-400" />
                  ) : i % 3 === 1 ? (
                    <Network className="h-4 w-4 text-blue-400" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-green-400" />
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Status text and progress */}
        <div className="space-y-6">
          <motion.div
            key={stage}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center justify-center gap-3"
          >
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-blue-500">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              >
                <Sparkles className="h-4 w-4 text-white" />
              </motion.div>
            </div>
            <h2 className="text-2xl font-medium text-foreground">
              {stages[stage]}
            </h2>
          </motion.div>
          
          {/* Progress indicator */}
          <div className="w-full max-w-md mx-auto">
            <div className="h-3 bg-muted rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-purple-500 via-blue-500 to-green-500"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 8, ease: "easeInOut" }}
              />
            </div>
            <p className="text-sm text-muted-foreground mt-3">
              Building a comprehensive understanding of you...
            </p>
          </div>

          {/* Processing indicators */}
          <div className="flex justify-center gap-2">
            {[...Array(4)].map((_, i) => (
              <motion.div
                key={i}
                className="w-2 h-2 bg-purple-500 rounded-full"
                animate={{ 
                  scale: [1, 1.5, 1],
                  opacity: [0.3, 1, 0.3]
                }}
                transition={{ 
                  duration: 1.5,
                  delay: i * 0.2,
                  repeat: Infinity
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
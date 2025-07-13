import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Brain, Sparkles } from "lucide-react";
import { useLocation } from "wouter";

interface KnowledgeGraphBuilderProps {
  userData: any;
  onComplete: () => void;
}

export default function KnowledgeGraphBuilder({ userData, onComplete }: KnowledgeGraphBuilderProps) {
  const [stage, setStage] = useState(0);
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
    let finalRedirectTimer: NodeJS.Timeout;
    let maxTimeoutTimer: NodeJS.Timeout;

    // Simple stage progression
    stageTimer = setInterval(() => {
      setStage(prev => {
        if (prev < stages.length - 1) {
          return prev + 1;
        } else {
          clearInterval(stageTimer);
          finalRedirectTimer = setTimeout(() => {
            setLocation('/knowledge-graph?onboarding=complete');
          }, 1000);
          return prev;
        }
      });
    }, 2000);

    // Force completion after maximum time to prevent hanging
    maxTimeoutTimer = setTimeout(() => {
      console.log("Force completing knowledge graph builder due to timeout");
      clearInterval(stageTimer);
      clearTimeout(finalRedirectTimer);
      setLocation('/knowledge-graph?onboarding=complete');
    }, 13000); // Maximum 13 seconds

    return () => {
      clearInterval(stageTimer);
      clearTimeout(finalRedirectTimer);
      clearTimeout(maxTimeoutTimer);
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
            className="relative w-[300px] h-[300px] mx-auto"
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

            {/* Simplified neural pathways */}
            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 300 300">
              {/* Static neural connections */}
              <motion.circle
                cx="75"
                cy="75"
                r="4"
                fill="rgb(139, 92, 246)"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 0.7 }}
                transition={{ delay: 0.5, duration: 0.5 }}
              />
              <motion.circle
                cx="225"
                cy="75"
                r="4"
                fill="rgb(139, 92, 246)"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 0.7 }}
                transition={{ delay: 1, duration: 0.5 }}
              />
              <motion.circle
                cx="75"
                cy="225"
                r="4"
                fill="rgb(139, 92, 246)"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 0.7 }}
                transition={{ delay: 1.5, duration: 0.5 }}
              />
              <motion.circle
                cx="225"
                cy="225"
                r="4"
                fill="rgb(139, 92, 246)"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 0.7 }}
                transition={{ delay: 2, duration: 0.5 }}
              />
              
              {/* Connection lines */}
              <motion.line
                x1="75"
                y1="75"
                x2="225"
                y2="75"
                stroke="rgba(139, 92, 246, 0.4)"
                strokeWidth="2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 2.5, duration: 1 }}
              />
              <motion.line
                x1="75"
                y1="75"
                x2="75"
                y2="225"
                stroke="rgba(139, 92, 246, 0.4)"
                strokeWidth="2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 3, duration: 1 }}
              />
            </svg>
          </motion.div>
        </div>

        {/* Progress indicators */}
        <div className="space-y-6">
          <motion.div
            key={stage}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center justify-center gap-3"
          >
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-500">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <h2 className="text-xl font-medium text-foreground">
              {stages[stage]}
            </h2>
          </motion.div>
          
          {/* Progress bar */}
          <div className="w-full max-w-md mx-auto">
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-purple-500 to-blue-500"
                initial={{ width: "0%" }}
                animate={{ width: `${((stage + 1) / stages.length) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {stage + 1} of {stages.length} steps complete
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
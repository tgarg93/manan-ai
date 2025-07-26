import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, Heart, Target, Shield, Users, Sparkles, ArrowRight } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface OnboardingCompletionFlowProps {
  onComplete: () => void;
}

interface KnowledgeNode {
  id: number;
  type: string;
  label: string;
  description?: string;
  confidence: number;
}

interface KnowledgeGraph {
  nodes: KnowledgeNode[];
  relationships: any[];
}

const nodeTypeIcons: { [key: string]: any } = {
  'Values': Heart,
  'Goals': Target,
  'Fears': Shield,
  'Desires': Sparkles,
  'Habits': Users,
  'Roles': Users,
  'Events': Brain,
  'Feelings': Heart,
  'People': Users,
  'Context': Brain
};

const nodeTypeDescriptions: { [key: string]: string } = {
  'Values': 'Core principles that guide your decisions',
  'Goals': 'Aspirations you\'re working toward',
  'Fears': 'Concerns and challenges you face',
  'Desires': 'What you truly want in life',
  'Habits': 'Patterns and behaviors in your routine',
  'Roles': 'Different aspects of your identity',
  'Events': 'Significant experiences that shape you',
  'Feelings': 'Emotional states and responses',
  'People': 'Important relationships in your life',
  'Context': 'Situational factors that influence you'
};

export default function OnboardingCompletionFlow({ onComplete }: OnboardingCompletionFlowProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [knowledgeReady, setKnowledgeReady] = useState(false);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  console.log("OnboardingCompletionFlow rendered, currentStep:", currentStep, "knowledgeReady:", knowledgeReady);
  
  useEffect(() => {
    console.log("OnboardingCompletionFlow mounted");
    return () => console.log("OnboardingCompletionFlow unmounted");
  }, []);
  
  // Debug when knowledge graph data changes
  useEffect(() => {
    console.log("Knowledge graph data changed:", {
      isLoading: graphLoading,
      hasData: !!knowledgeGraph,
      nodeCount: knowledgeGraph?.nodes?.length || 0
    });
  }, [knowledgeGraph, graphLoading]);
  
  // Fetch knowledge graph data
  const { data: knowledgeGraph, isLoading: graphLoading } = useQuery<KnowledgeGraph>({
    queryKey: ["/api/knowledge-graph"],
    staleTime: 0,
    gcTime: 0,
    retry: 3,
    retryDelay: 1000,
  });

  const steps = [
    {
      id: 'building',
      text: "Let me analyze everything you've shared and build your personal knowledge graph...",
      duration: 3000,
      showAnimation: true
    },
    {
      id: 'analyzing',
      text: "I'm mapping out your values, goals, and what drives you...",
      duration: 2500,
      showAnimation: true
    },
    {
      id: 'ready',
      text: "Perfect! Here's what I've learned about you:",
      duration: 1500,
      showAnimation: false
    }
  ];

  // Group nodes by type
  const nodesByType = knowledgeGraph?.nodes.reduce((acc, node) => {
    if (!acc[node.type]) acc[node.type] = [];
    acc[node.type].push(node);
    return acc;
  }, {} as { [key: string]: KnowledgeNode[] }) || {};

  // Auto-advance through steps
  useEffect(() => {
    console.log("Step effect triggered for step:", currentStep, "of", steps.length);
    
    if (currentStep < steps.length) {
      const step = steps[currentStep];
      console.log("Starting step:", step.id, "text:", step.text);
      
      // Type out the text
      setIsTyping(true);
      setDisplayedText('');
      
      let charIndex = 0;
      const typeInterval = setInterval(() => {
        if (charIndex < step.text.length) {
          setDisplayedText(step.text.substring(0, charIndex + 1));
          charIndex++;
        } else {
          setIsTyping(false);
          clearInterval(typeInterval);
          console.log("Finished typing for step:", step.id, "waiting", step.duration, "ms");
          
          // Wait for step duration, then advance
          setTimeout(() => {
            console.log("Advancing from step:", currentStep, "ready state:", currentStep === steps.length - 1);
            if (currentStep === steps.length - 1) {
              console.log("Setting knowledge ready to true");
              setKnowledgeReady(true);
            } else {
              console.log("Moving to next step:", currentStep + 1);
              setCurrentStep(currentStep + 1);
            }
          }, step.duration);
        }
      }, 30);

      return () => clearInterval(typeInterval);
    }
  }, [currentStep]);

  // Neural animation component
  const NeuralAnimation = () => (
    <div className="relative w-32 h-32 mx-auto mb-8">
      <motion.div
        className="absolute inset-0 rounded-full border-2 border-purple-500/30"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.6, 0.3]
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      <motion.div
        className="absolute inset-4 rounded-full border-2 border-purple-400/50"
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.5, 0.8, 0.5]
        }}
        transition={{
          duration: 2,
          delay: 0.5,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      <motion.div
        className="absolute inset-8 rounded-full bg-purple-500/20 flex items-center justify-center"
        animate={{
          rotate: 360
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "linear"
        }}
      >
        <Brain className="h-8 w-8 text-purple-400" />
      </motion.div>
    </div>
  );

  // Knowledge category component
  const KnowledgeCategory = ({ type, nodes }: { type: string; nodes: KnowledgeNode[] }) => {
    const Icon = nodeTypeIcons[type] || Brain;
    
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="p-4 mb-4 bg-card/50 backdrop-blur border-border/50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
              <Icon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="font-medium text-foreground">{type}</h3>
              <p className="text-sm text-muted-foreground">{nodeTypeDescriptions[type]}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {nodes.slice(0, 3).map((node) => (
              <Badge 
                key={node.id} 
                variant="secondary" 
                className="text-xs bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300"
              >
                {node.label}
              </Badge>
            ))}
            {nodes.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{nodes.length - 3} more
              </Badge>
            )}
          </div>
        </Card>
      </motion.div>
    );
  };

  if (graphLoading || !knowledgeGraph) {
    console.log("OnboardingCompletionFlow: Loading state, graphLoading:", graphLoading, "knowledgeGraph:", knowledgeGraph);
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <NeuralAnimation />
          <h1 className="text-2xl font-medium text-foreground mb-4">
            Building your knowledge graph...
          </h1>
          <p className="text-muted-foreground">
            This may take a moment as I process your responses.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-2xl mx-auto text-center">
        <AnimatePresence mode="wait">
          {!knowledgeReady ? (
            <motion.div
              key="analysis"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {steps[currentStep]?.showAnimation && <NeuralAnimation />}
              
              <div className="min-h-[60px] flex items-center justify-center">
                <h1 className="text-2xl font-medium text-foreground">
                  {displayedText}
                  {isTyping && (
                    <motion.span
                      animate={{ opacity: [1, 0] }}
                      transition={{ duration: 0.8, repeat: Infinity }}
                      className="ml-1"
                    >
                      |
                    </motion.span>
                  )}
                </h1>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center mx-auto mb-4">
                  <Brain className="h-8 w-8 text-white" />
                </div>
                <h1 className="text-3xl font-bold text-foreground mb-2">
                  Your Personal Knowledge Graph
                </h1>
                <p className="text-lg text-muted-foreground">
                  Here's what I've learned about what drives you
                </p>
              </div>

              <div className="grid gap-4 max-w-xl mx-auto text-left">
                {Object.entries(nodesByType)
                  .filter(([_, nodes]) => nodes.length > 0)
                  .map(([type, nodes]) => (
                    <KnowledgeCategory key={type} type={type} nodes={nodes} />
                  ))}
              </div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
                className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-6 text-left"
              >
                <h3 className="font-medium text-foreground mb-3">How I'll help you:</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <Target className="h-4 w-4 text-purple-500 mt-0.5 flex-shrink-0" />
                    I'll proactively help you achieve your goals with personalized guidance
                  </li>
                  <li className="flex items-start gap-2">
                    <Shield className="h-4 w-4 text-purple-500 mt-0.5 flex-shrink-0" />
                    I'll help you address fears and challenges while staying true to your values
                  </li>
                  <li className="flex items-start gap-2">
                    <Brain className="h-4 w-4 text-purple-500 mt-0.5 flex-shrink-0" />
                    The more you share, the better I understand and support you
                  </li>
                </ul>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.5 }}
              >
                <Button 
                  onClick={onComplete}
                  size="lg"
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                >
                  Start journaling with Manan
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
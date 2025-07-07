import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Heart, ArrowRight, ArrowLeft, Sparkles, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface OnboardingData {
  name: string;
  pronouns: string;
  birthday: string;
  relationship: string;
  currentFocus: string;
  focusReason: string;
  challenges: string;
  coreValue: string;
  journalingHabit: string;
  currentMood: string;
}

interface OnboardingStep {
  id: keyof OnboardingData;
  question: string;
  context: string;
  placeholder: string;
  type: 'input' | 'textarea' | 'select';
  options?: string[];
  responseMessage: (answer: string) => string;
}

const steps: OnboardingStep[] = [
  {
    id: 'name',
    question: "What should I call you?",
    context: "I want to talk to you like a real person.",
    placeholder: "Your name...",
    type: 'input',
    responseMessage: (name) => `Nice to meet you, ${name}! 👋`
  },
  {
    id: 'pronouns',
    question: "What are your pronouns?",
    context: "So I can refer to you respectfully.",
    placeholder: "they/them, she/her, he/him, etc.",
    type: 'input',
    responseMessage: () => "Got it — I'll keep that in mind."
  },
  {
    id: 'birthday',
    question: "When's your birthday?",
    context: "This helps me understand where you are in life.",
    placeholder: "MM/DD/YYYY or just your age",
    type: 'input',
    responseMessage: () => "Thanks for sharing that with me."
  },
  {
    id: 'relationship',
    question: "What's your relationship status?",
    context: "Relationships shape your world.",
    placeholder: "Single, married, it's complicated...",
    type: 'input',
    responseMessage: () => "Relationships are such an important part of life."
  },
  {
    id: 'currentFocus',
    question: "What are you most focused on right now?",
    context: "Let's anchor around what matters most.",
    placeholder: "Career growth, health, relationships, learning...",
    type: 'textarea',
    responseMessage: () => "That sounds really important to you."
  },
  {
    id: 'focusReason',
    question: "Why does this matter so much to you?",
    context: "Knowing the 'why' helps me support your deeper drive.",
    placeholder: "Share what motivates you...",
    type: 'textarea',
    responseMessage: () => "I can feel how meaningful this is for you."
  },
  {
    id: 'challenges',
    question: "What's holding you back or getting in your way?",
    context: "I coach best when I know what's in your way.",
    placeholder: "Fear, time, resources, habits...",
    type: 'textarea',
    responseMessage: () => "Thanks for being honest about that."
  },
  {
    id: 'coreValue',
    question: "What's one value you really live by?",
    context: "Your values guide everything.",
    placeholder: "Authenticity, kindness, growth...",
    type: 'input',
    responseMessage: () => "That's a beautiful value to live by."
  },
  {
    id: 'journalingHabit',
    question: "How often do you usually reflect or journal?",
    context: "Let me match your reflection rhythm.",
    placeholder: "Daily, weekly, when I'm stressed...",
    type: 'input',
    responseMessage: () => "Perfect — I'll tune into that rhythm."
  },
  {
    id: 'currentMood',
    question: "How are you feeling right now? (optional)",
    context: "A quick vibe check helps me tune in.",
    placeholder: "Excited, overwhelmed, hopeful...",
    type: 'input',
    responseMessage: () => "Thanks for letting me know where you're at."
  }
];

interface OnboardingFlowProps {
  onComplete: (data: OnboardingData) => void;
  onSkip?: () => void;
  saveToServer?: boolean;
}

export default function OnboardingFlow({ onComplete, onSkip, saveToServer = false }: OnboardingFlowProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [responses, setResponses] = useState<OnboardingData>({
    name: '',
    pronouns: '',
    birthday: '',
    relationship: '',
    currentFocus: '',
    focusReason: '',
    challenges: '',
    coreValue: '',
    journalingHabit: '',
    currentMood: ''
  });
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [showResponse, setShowResponse] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const progress = ((currentStep + 1) / steps.length) * 100;
  const step = steps[currentStep];

  const handleNext = async () => {
    if (!currentAnswer.trim() && currentStep !== steps.length - 1) return;

    // Update responses
    const newResponses = {
      ...responses,
      [step.id]: currentAnswer
    };
    setResponses(newResponses);

    // Show response message
    setShowResponse(true);

    // Wait for animation, then proceed
    setTimeout(async () => {
      setShowResponse(false);
      
      if (currentStep === steps.length - 1) {
        // Final step - complete onboarding
        localStorage.setItem('onboardingData', JSON.stringify(newResponses));
        
        if (saveToServer) {
          setIsSaving(true);
          try {
            await apiRequest("POST", "/api/onboarding", newResponses);
            toast({
              title: "Onboarding completed!",
              description: "Your personal profile has been saved.",
            });
          } catch (error) {
            console.error("Failed to save onboarding data:", error);
            toast({
              title: "Saved locally",
              description: "Onboarding data saved locally. Server sync will retry later.",
              variant: "destructive",
            });
          } finally {
            setIsSaving(false);
          }
        }
        
        onComplete(newResponses);
      } else {
        // Move to next step
        setCurrentStep(currentStep + 1);
        setCurrentAnswer('');
      }
    }, 2000);
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setCurrentAnswer(responses[steps[currentStep - 1].id]);
    }
  };

  const handleSkip = () => {
    if (onSkip) {
      onSkip();
    }
  };

  if (currentStep >= steps.length) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 flex items-center justify-center p-6"
      >
        <Card className="w-full max-w-lg text-center">
          <CardContent className="pt-8 pb-8">
            <div className="mb-6">
              <Sparkles className="h-12 w-12 text-purple-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">
                Thanks, {responses.name}!
              </h2>
              <p className="text-muted-foreground">
                Your personal knowledge graph is now taking shape. Let's begin your mindful journey.
              </p>
            </div>
            <Button 
              onClick={() => onComplete(responses)} 
              className="w-full"
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Enter Manan"
              )}
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 flex items-center justify-center p-6">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="flex items-center justify-between mb-4">
            <div className="text-2xl font-light text-purple-600 dark:text-purple-400">मनन</div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleSkip}
              className="text-muted-foreground hover:text-foreground"
            >
              Skip
            </Button>
          </div>
          <Progress value={progress} className="mb-4" />
          <CardTitle className="text-sm text-muted-foreground font-normal">
            Step {currentStep + 1} of {steps.length}
          </CardTitle>
        </CardHeader>

        <CardContent>
          <AnimatePresence mode="wait">
            {!showResponse ? (
              <motion.div
                key={`question-${currentStep}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                <div className="text-center space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {step.context}
                  </p>
                  <h2 className="text-xl font-semibold text-foreground">
                    {step.question}
                  </h2>
                </div>

                <div className="space-y-4">
                  {step.type === 'textarea' ? (
                    <Textarea
                      value={currentAnswer}
                      onChange={(e) => setCurrentAnswer(e.target.value)}
                      placeholder={step.placeholder}
                      className="min-h-[100px] resize-none"
                      autoFocus
                    />
                  ) : (
                    <Input
                      value={currentAnswer}
                      onChange={(e) => setCurrentAnswer(e.target.value)}
                      placeholder={step.placeholder}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && currentAnswer.trim()) {
                          handleNext();
                        }
                      }}
                    />
                  )}

                  <div className="flex justify-between gap-3">
                    <Button
                      variant="outline"
                      onClick={handleBack}
                      disabled={currentStep === 0}
                      className="flex-1"
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back
                    </Button>
                    <Button
                      onClick={handleNext}
                      disabled={!currentAnswer.trim() && currentStep !== steps.length - 1}
                      className="flex-1"
                    >
                      {currentStep === steps.length - 1 ? 'Finish' : 'Next'}
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`response-${currentStep}`}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className="text-center py-8"
              >
                <Heart className="h-8 w-8 text-pink-500 mx-auto mb-4" />
                <p className="text-lg text-foreground">
                  {step.responseMessage(currentAnswer)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </div>
  );
}
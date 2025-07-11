import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  placeholder: string;
  type: 'input' | 'textarea' | 'select' | 'date';
  options?: string[];
  responseMessage: (answer: string) => string;
}

const steps: OnboardingStep[] = [
  {
    id: 'name',
    question: "Hi there, I'm Manan. What should I call you?",
    placeholder: "Your name...",
    type: 'input',
    responseMessage: (name) => `Nice to meet you, ${name}!`
  },
  {
    id: 'pronouns',
    question: "What's your sex, so I can understand you better?",
    placeholder: "Select your sex",
    type: 'select',
    options: ['Male', 'Female', 'Non-binary', 'Prefer not to say'],
    responseMessage: () => "Got it — I'll keep that in mind."
  },
  {
    id: 'birthday',
    question: "When's your birthday? This helps me understand where you are in life.",
    placeholder: "MM/DD/YYYY",
    type: 'date',
    responseMessage: () => "Thanks for sharing that with me."
  },
  {
    id: 'relationship',
    question: "What's your relationship status? Relationships shape your world.",
    placeholder: "Select relationship status",
    type: 'select',
    options: ['Single', 'In a Relationship', 'Married', 'It\'s Complicated', 'Prefer Not to Say'],
    responseMessage: () => "Relationships are such an important part of life."
  },
  {
    id: 'currentFocus',
    question: "What are you most focused on right now? Let's anchor around what matters most.",
    placeholder: "Career growth, health, relationships, learning...",
    type: 'textarea',
    responseMessage: () => "That sounds really important to you."
  },
  {
    id: 'focusReason',
    question: "Why does this matter so much to you? Knowing the 'why' helps me support your deeper drive.",
    placeholder: "Share what motivates you...",
    type: 'textarea',
    responseMessage: () => "I can feel how meaningful this is for you."
  },
  {
    id: 'challenges',
    question: "What's holding you back or getting in your way? I coach best when I know what's in your way.",
    placeholder: "Fear, time, resources, habits...",
    type: 'textarea',
    responseMessage: () => "Thanks for being honest about that."
  },
  {
    id: 'coreValue',
    question: "What's one value you really live by? Your values guide everything.",
    placeholder: "Authenticity, kindness, growth...",
    type: 'input',
    responseMessage: () => "That's a beautiful value to live by."
  },
  {
    id: 'journalingHabit',
    question: "How often do you usually reflect or journal? Let me match your reflection rhythm.",
    placeholder: "Select frequency",
    type: 'select',
    options: ['Daily', 'Few Times a Week', 'Weekly', 'Monthly', 'When I\'m Stressed', 'Rarely', 'Never'],
    responseMessage: () => "Perfect — I'll tune into that rhythm."
  },
  {
    id: 'currentMood',
    question: "How are you feeling right now? A quick vibe check helps me tune in. (optional)",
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
  const [displayedText, setDisplayedText] = useState('');
  const [isTypingComplete, setIsTypingComplete] = useState(false);
  const [responseText, setResponseText] = useState('');
  const [isResponseTyping, setIsResponseTyping] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [introComplete, setIntroComplete] = useState(false);
  const { toast } = useToast();

  const progress = ((currentStep + 1) / steps.length) * 100;
  const step = steps[currentStep];

  // Intro animation effect
  useEffect(() => {
    if (showIntro) {
      const introTimer = setTimeout(() => {
        setShowIntro(false);
        setTimeout(() => {
          setIntroComplete(true);
        }, 800); // Wait for logo transition to complete
      }, 2000); // Show intro logo for 2 seconds
      
      return () => clearTimeout(introTimer);
    }
  }, [showIntro]);

  // Typing animation effect
  useEffect(() => {
    if (!step || !introComplete) return;
    
    setDisplayedText('');
    setIsTypingComplete(false);
    setCurrentAnswer('');
    
    const text = step.question;
    let index = 0;
    
    const typeInterval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.substring(0, index + 1));
        index++;
      } else {
        setIsTypingComplete(true);
        clearInterval(typeInterval);
      }
    }, 33); // Adjust typing speed here (slowed down by 10%)
    
    return () => clearInterval(typeInterval);
  }, [currentStep, introComplete]);

  const handleNext = async () => {
    if (!currentAnswer.trim() && currentStep !== steps.length - 1) return;

    // Update responses
    const newResponses = {
      ...responses,
      [step.id]: currentAnswer
    };
    setResponses(newResponses);

    // Show response message with typing animation
    setShowResponse(true);
    setIsResponseTyping(true);
    setResponseText('');
    
    const responseMessage = step.responseMessage(currentAnswer);
    let index = 0;
    
    const responseInterval = setInterval(() => {
      if (index < responseMessage.length) {
        setResponseText(responseMessage.substring(0, index + 1));
        index++;
      } else {
        setIsResponseTyping(false);
        clearInterval(responseInterval);
        
        // Wait a bit longer after response completes, then proceed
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
          }
        }, 1500);
      }
    }, 40);
  };

  const handleBack = () => {
    if (currentStep > 0) {
      const prevStep = currentStep - 1;
      setCurrentStep(prevStep);
      setCurrentAnswer(responses[steps[prevStep].id]);
    }
  };

  const renderInput = () => {
    if (!isTypingComplete) return null;

    switch (step.type) {
      case 'select':
        return (
          <Select value={currentAnswer} onValueChange={setCurrentAnswer}>
            <SelectTrigger className="w-full bg-background border-border text-foreground">
              <SelectValue placeholder={step.placeholder} />
            </SelectTrigger>
            <SelectContent>
              {step.options?.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      
      case 'date':
        return (
          <Input
            type="date"
            value={currentAnswer}
            onChange={(e) => setCurrentAnswer(e.target.value)}
            className="w-full bg-background border-border text-foreground"
            autoFocus
          />
        );
      
      case 'textarea':
        return (
          <Textarea
            value={currentAnswer}
            onChange={(e) => setCurrentAnswer(e.target.value)}
            placeholder={step.placeholder}
            className="w-full min-h-[100px] resize-none bg-background border-border text-foreground placeholder:text-muted-foreground"
            autoFocus
          />
        );
      
      default:
        return (
          <Input
            value={currentAnswer}
            onChange={(e) => setCurrentAnswer(e.target.value)}
            placeholder={step.placeholder}
            className="w-full bg-background border-border text-foreground placeholder:text-muted-foreground"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter' && currentAnswer.trim()) {
                handleNext();
              }
            }}
          />
        );
    }
  };

  const handleSkip = () => {
    if (onSkip) {
      onSkip();
    }
  };

  if (currentStep >= steps.length) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-lg"
        >
          <div className="mb-8">
            <Sparkles className="h-16 w-16 text-purple-500 mx-auto mb-6" />
            <h1 className="text-4xl font-bold text-foreground mb-4">
              Thanks, {responses.name}!
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Your personal knowledge graph is now taking shape. Let's begin your mindful journey.
            </p>
          </div>
          <Button 
            onClick={() => onComplete(responses)} 
            size="lg"
            className="px-8 py-4 text-lg"
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-5 w-5 mr-3 animate-spin" />
                Saving...
              </>
            ) : (
              "Enter Manan"
            )}
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header with back button and progress */}
      <div className="flex items-center justify-between p-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          disabled={currentStep === 0}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <motion.div 
          className="text-3xl font-light text-foreground"
          initial={showIntro ? { scale: 3, x: 0, y: 200 } : false}
          animate={showIntro ? { scale: 3, x: 0, y: 200 } : { scale: 1, x: 0, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          मनन
        </motion.div>
        <div className="w-16" /> {/* Spacer for balance */}
      </div>

      {/* Progress bar */}
      <div className="px-6 mb-8">
        <Progress 
          value={progress} 
          className="h-1" 
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl">
          {introComplete ? (
            /* Fixed height container to prevent shifting */
            <div className="h-[350px] flex flex-col">
              {/* Question/Response area - always in same position */}
              <div className="text-center mb-8">
                <h1 className="text-3xl md:text-4xl font-light text-foreground leading-relaxed h-[120px] flex items-center justify-center text-center">
                  <AnimatePresence mode="wait">
                    {!showResponse ? (
                      <motion.span
                        key={`question-${currentStep}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        {displayedText}
                        {!isTypingComplete && (
                          <motion.span
                            animate={{ opacity: [0, 1, 0] }}
                            transition={{ duration: 1, repeat: Infinity }}
                            className="ml-1"
                          >
                            |
                          </motion.span>
                        )}
                      </motion.span>
                    ) : (
                      <motion.span
                        key={`response-${currentStep}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        {responseText}
                        {isResponseTyping && (
                          <motion.span
                            animate={{ opacity: [0, 1, 0] }}
                            transition={{ duration: 1, repeat: Infinity }}
                            className="ml-1"
                          >
                            |
                          </motion.span>
                        )}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </h1>
              </div>

              {/* Input area - only shows during question phase */}
              <div className="flex-1 flex flex-col justify-start">
                <AnimatePresence>
                  {!showResponse && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: isTypingComplete ? 1 : 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3, delay: 0.2 }}
                      className="space-y-6"
                    >
                      {renderInput()}

                      {/* Next button */}
                      <div className="flex justify-center pt-6">
                        <Button
                          onClick={handleNext}
                          disabled={!currentAnswer.trim() && currentStep !== steps.length - 1}
                          className="px-8"
                        >
                          {currentStep === steps.length - 1 ? 'Finish' : 'Next'}
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
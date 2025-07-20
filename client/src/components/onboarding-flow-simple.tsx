import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Heart, ArrowRight, ArrowLeft, Sparkles, Loader2, Mic, Square } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import DataAnalysisAnimation from "./data-analysis-animation";
import { useSpeechRecognition } from "@/lib/speech-api";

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
  subtitle?: string;
  placeholder: string;
  type: 'input' | 'textarea' | 'select' | 'date';
  options?: string[];
  responseMessage: (answer: string, responses?: OnboardingData) => string;
  showRecommendations?: boolean;
  singleSelection?: boolean; // Only allow one recommendation selection
  canSkip?: boolean;
}

function generateMoodRecommendations(): string[] {
  return [
    '😄 Excited',
    '😰 Anxious', 
    '😌 Calm',
    '💪 Motivated',
    '😔 Overwhelmed'
  ];
}

function generateFocusRecommendations(): string[] {
  return [
    'Career growth',
    'Health and fitness',
    'Relationships',
    'Personal development',
    'Creative projects'
  ];
}

function generateReasonRecommendations(): string[] {
  return [
    'Building a better future',
    'Proving to myself I can do it',
    'Creating stability for my family',
    'Finding fulfillment and purpose',
    'Overcoming past limitations'
  ];
}

function generateChallengesRecommendations(): string[] {
  return [
    'Time management',
    'Self-doubt and fear',
    'Lack of motivation',
    'Financial constraints',
    'Work-life balance'
  ];
}

function generateValuesRecommendations(): string[] {
  return [
    'Authenticity and honesty',
    'Growth and learning',
    'Kindness and compassion',
    'Freedom and independence',
    'Family and relationships'
  ];
}

const steps: OnboardingStep[] = [
  {
    id: 'name',
    question: "Hi there, I'm Manan—my name comes from the Sanskrit word for deep reflection. Think of me as your pocket coach: I help you capture your thoughts, map out what really matters, and send little nudges to keep you on track. Let's get to know each other. What should I call you?",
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
    question: "When's your birthday? I love celebrating milestones.",
    placeholder: "Select date",
    type: 'date',
    responseMessage: (birthday) => {
      // Handle timezone issues by creating date from components
      const [year, month, day] = birthday.split('-').map(Number);
      const date = new Date(year, month - 1, day); // month is 0-indexed
      const monthName = date.toLocaleString('default', { month: 'long' });
      const dayNumber = date.getDate();
      return `${monthName} ${dayNumber} — I'll remember that! 🎉`;
    }
  },
  {
    id: 'relationship',
    question: "What's your relationship status? Context helps me coach better.",
    placeholder: "Select status",
    type: 'select',
    options: ['Single', 'In a relationship', 'Married', 'Divorced', 'Widowed', 'It\'s complicated', 'Prefer not to say'],
    responseMessage: (answer) => {
      if (answer === 'Single') {
        return "Single life has its own beautiful freedom and possibilities.";
      } else if (answer === 'In a relationship' || answer === 'Married') {
        return "Having someone special makes the journey richer.";
      } else {
        return "Every relationship status has its own gifts and challenges.";
      }
    }
  },
  {
    id: 'currentFocus',
    question: "What is the one thing you are most focused on right now?",
    placeholder: "Career growth, health, relationships, learning...",
    type: 'textarea',
    showRecommendations: true,
    singleSelection: true, // Only allow one selection for this question
    canSkip: true,
    responseMessage: (answer) => {
      const lowerAnswer = answer.toLowerCase();
      if (lowerAnswer.includes('career') || lowerAnswer.includes('work') || lowerAnswer.includes('job')) {
        return "Career growth is a powerful investment. Great to see you taking charge!";
      } else if (lowerAnswer.includes('health') || lowerAnswer.includes('fitness') || lowerAnswer.includes('wellness')) {
        return "Health is your foundation. Wonderful that you're prioritizing yourself!";
      } else if (lowerAnswer.includes('relationship') || lowerAnswer.includes('family') || lowerAnswer.includes('love')) {
        return "Relationships hold life's deepest meaning. Investing in people is valuable.";
      } else if (lowerAnswer.includes('learning') || lowerAnswer.includes('education') || lowerAnswer.includes('skill')) {
        return "A curious mind is a gift! Learning keeps life exciting.";
      } else if (lowerAnswer.includes('personal') || lowerAnswer.includes('growth') || lowerAnswer.includes('self')) {
        return "Personal growth is the most important work. Beautiful commitment.";
      } else {
        return "That sounds meaningful. Clarity on what matters is powerful.";
      }
    }
  },
  {
    id: 'focusReason',
    question: "Why does this matter so much to you? Knowing the 'why' helps me support your deeper drive.",
    placeholder: "Share what motivates you...",
    type: 'textarea',
    showRecommendations: true,
    responseMessage: (answer) => {
      const lowerAnswer = answer.toLowerCase();
      if (lowerAnswer.includes('family') || lowerAnswer.includes('loved ones') || lowerAnswer.includes('children')) {
        return "Family is a powerful motivator. That love drives real dedication.";
      } else if (lowerAnswer.includes('future') || lowerAnswer.includes('tomorrow') || lowerAnswer.includes('legacy')) {
        return "Building for tomorrow shows wisdom. Creating something lasting is beautiful.";
      } else if (lowerAnswer.includes('happiness') || lowerAnswer.includes('fulfillment') || lowerAnswer.includes('joy')) {
        return "Pursuing genuine fulfillment is worthwhile. Your self-awareness is inspiring.";
      } else {
        return "I can feel how meaningful this is. Your why will keep you moving forward.";
      }
    }
  },
  {
    id: 'challenges',
    question: "What's holding you back or getting in your way? I coach best when I know what's in your way.",
    placeholder: "Fear, time, resources, habits...",
    type: 'textarea',
    showRecommendations: true,
    responseMessage: (answer) => {
      const lowerAnswer = answer.toLowerCase();
      if (lowerAnswer.includes('time') || lowerAnswer.includes('busy') || lowerAnswer.includes('schedule')) {
        return "Time feels scarce. Small, consistent steps create progress.";
      } else if (lowerAnswer.includes('fear') || lowerAnswer.includes('anxiety') || lowerAnswer.includes('scared')) {
        return "Fear is natural when pursuing something important. You're showing courage.";
      } else if (lowerAnswer.includes('motivation') || lowerAnswer.includes('discipline') || lowerAnswer.includes('procrastination')) {
        return "Motivation fluctuates. Systems and habits carry you forward.";
      } else {
        return "Thanks for the honesty. Recognizing obstacles is the first step.";
      }
    }
  },
  {
    id: 'coreValue',
    question: "What values guide your decisions?",
    subtitle: "Select multiple",
    placeholder: "Authenticity, kindness, growth...",
    type: 'textarea',
    showRecommendations: true,
    responseMessage: (answer) => {
      const lowerAnswer = answer.toLowerCase();
      if (lowerAnswer.includes('authentic') || lowerAnswer.includes('genuine') || lowerAnswer.includes('honest')) {
        return "Authenticity is beautiful. Choosing to be genuine takes courage.";
      } else if (lowerAnswer.includes('kind') || lowerAnswer.includes('compassion') || lowerAnswer.includes('love')) {
        return "Kindness makes the world better. Your care for others is meaningful.";
      } else if (lowerAnswer.includes('growth') || lowerAnswer.includes('learning') || lowerAnswer.includes('development')) {
        return "Growth mindset means seeing life as continuous becoming. Powerful.";
      } else {
        return "Beautiful values. Your compass guides you toward right choices.";
      }
    }
  },
  {
    id: 'journalingHabit',
    question: "How often do you usually reflect or journal? Let me match your reflection rhythm.",
    placeholder: "Select frequency",
    type: 'select',
    options: ['Daily', 'Few Times a Week', 'Weekly', 'Monthly', 'When I\'m Stressed', 'Rarely', 'Never'],
    responseMessage: (answer) => {
      switch(answer) {
        case 'Daily':
          return "Daily practice shows commitment. That consistency will serve you well.";
        case 'Few Times a Week':
        case 'Weekly':
          return "Regular rhythm is wonderful. Good balance of processing and freshness.";
        case 'Monthly':
          return "Monthly gives great perspective on patterns. Quality over quantity.";
        case 'When I\'m Stressed':
          return "Stress-triggered reflection shows emotional awareness. Healthy processing.";
        case 'Rarely':
        case 'Never':
          return "No wrong way to begin. We'll find your natural rhythm.";
        default:
          return "Perfect — I'll tune into that rhythm.";
      }
    }
  },
  {
    id: 'currentMood',
    question: "How are you feeling right now?",
    placeholder: "Excited, overwhelmed, hopeful...",
    type: 'input',
    showRecommendations: true,
    responseMessage: (answer, responses) => {
      const lowerAnswer = answer.toLowerCase();
      const name = responses?.name || 'friend';
      if (lowerAnswer.includes('excited') || lowerAnswer.includes('energized') || lowerAnswer.includes('motivated')) {
        return `I feel your energy, ${name}! That excitement will fuel growth ahead.`;
      } else if (lowerAnswer.includes('nervous') || lowerAnswer.includes('anxious') || lowerAnswer.includes('overwhelmed')) {
        return `Natural to feel that way, ${name}. Those feelings mean you're being brave.`;
      } else if (lowerAnswer.includes('hopeful') || lowerAnswer.includes('optimistic') || lowerAnswer.includes('positive')) {
        return `Beautiful energy, ${name}. That optimism will guide you forward.`;
      } else {
        return `Thanks for sharing, ${name}. Honored to be part of your journey.`;
      }
    }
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
  const [displayedWords, setDisplayedWords] = useState<string[]>([]);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [responseText, setResponseText] = useState('');
  const [isResponseTyping, setIsResponseTyping] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [introComplete, setIntroComplete] = useState(false);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [showAutoComplete, setShowAutoComplete] = useState(false);
  const [showAnalysisAnimation, setShowAnalysisAnimation] = useState(false);
  const { toast } = useToast();

  // Voice recording state
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [voiceRecordingTime, setVoiceRecordingTime] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout>();
  
  const {
    isSupported: isVoiceSupported,
    transcript: voiceTranscript,
    startListening,
    stopListening,
    resetTranscript
  } = useSpeechRecognition();

  // Check if this is test environment
  const isTestUser = window.location.hostname.includes('localhost') || window.location.hostname.includes('replit.dev');

  // Voice recording effects
  useEffect(() => {
    if (voiceTranscript && isVoiceRecording) {
      setCurrentAnswer(voiceTranscript);
    }
  }, [voiceTranscript, isVoiceRecording]);

  useEffect(() => {
    if (isVoiceRecording) {
      intervalRef.current = setInterval(() => {
        setVoiceRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isVoiceRecording]);

  const progress = ((currentStep + 1) / steps.length) * 100;
  const step = steps[currentStep];

  // Auto-complete function for test users
  const handleAutoComplete = async () => {
    const testResponses = {
      name: 'Alex Test',
      pronouns: 'Male',
      birthday: '1990-05-15',
      relationship: 'Single',
      currentFocus: 'Career growth and professional development',
      focusReason: 'I want to build a better future for myself and prove that I can achieve my goals',
      challenges: 'Time management and self-doubt',
      coreValue: 'Authenticity, growth, and kindness',
      journalingHabit: 'I\'m new to journaling but excited to start this practice',
      currentMood: 'Excited and hopeful'
    };

    setResponses(testResponses);
    localStorage.setItem('onboardingData', JSON.stringify(testResponses));

    if (saveToServer) {
      setIsSaving(true);
      try {
        await apiRequest("POST", "/api/onboarding", testResponses);
        toast({
          title: "Test onboarding completed!",
          description: "Auto-filled with test data.",
          duration: 1000,
        });
      } catch (error) {
        console.error("Failed to save auto-complete data:", error);
        toast({
          title: "Saved locally",
          description: "Test data saved locally.",
          variant: "destructive",
          duration: 1000,
        });
      } finally {
        setIsSaving(false);
      }
    }

    // Show analysis animation for auto-complete too
    setShowAnalysisAnimation(true);
  };

  // Intro animation effect
  useEffect(() => {
    if (showIntro) {
      const introTimer = setTimeout(() => {
        setShowIntro(false);
        setTimeout(() => {
          setIntroComplete(true);
        }, 800); // Wait for logo transition to complete
      }, 1000); // Show intro logo for 1 second
      
      return () => clearTimeout(introTimer);
    }
  }, [showIntro]);

  // Typing animation effect with sentence-by-sentence fading
  useEffect(() => {
    if (!step || !introComplete) return;
    
    setDisplayedText('');
    setIsTypingComplete(false);
    setDisplayedWords([]);
    setCurrentWordIndex(0);
    // Clear current answer to prevent showing filled data from previous answers
    setCurrentAnswer('');
    setShowResponse(false);
    
    // Generate recommendations if needed
    if (step.showRecommendations) {
      let recs: string[] = [];
      if (step.id === 'currentFocus') {
        recs = generateFocusRecommendations();
      } else if (step.id === 'focusReason') {
        recs = generateReasonRecommendations();
      } else if (step.id === 'challenges') {
        recs = generateChallengesRecommendations();
      } else if (step.id === 'coreValue') {
        recs = generateValuesRecommendations();
      } else if (step.id === 'currentMood') {
        recs = generateMoodRecommendations();
      }
      setRecommendations(recs);
    } else {
      setRecommendations([]);
    }
    
    // Split text into words for character-by-character typing
    const words = step.question.split(' ').filter(w => w.trim());
    let wordIndex = 0;
    let charIndex = 0;
    
    const typeCharacter = () => {
      if (wordIndex >= words.length) {
        setIsTypingComplete(true);
        return;
      }
      
      const currentWord = words[wordIndex];
      
      if (charIndex < currentWord.length) {
        // Update the current word being typed
        const partialWord = currentWord.substring(0, charIndex + 1);
        setDisplayedWords(prev => {
          const newWords = [...prev];
          newWords[wordIndex] = partialWord;
          return newWords;
        });
        setCurrentWordIndex(wordIndex);
        charIndex++;
        
        // Continue typing current word
        setTimeout(typeCharacter, 50); // Character typing speed
      } else {
        // Word complete, move to next word
        charIndex = 0;
        wordIndex++;
        
        // Add space and start next word
        setTimeout(typeCharacter, 150); // Pause between words
      }
    };
    
    typeCharacter();
  }, [currentStep, introComplete]);

  // Voice recording functions
  const startVoiceRecording = useCallback(() => {
    if (!isVoiceSupported) {
      toast({
        title: "Voice not supported",
        description: "Speech recognition is not available in your browser.",
        variant: "destructive",
      });
      return;
    }

    setIsVoiceRecording(true);
    setVoiceRecordingTime(0);
    resetTranscript();
    startListening();
  }, [isVoiceSupported, resetTranscript, startListening, toast]);

  const stopVoiceRecording = useCallback(() => {
    setIsVoiceRecording(false);
    setVoiceRecordingTime(0);
    stopListening();
  }, [stopListening]);

  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Check if current step should have voice functionality
  const shouldShowVoiceControls = () => {
    return step?.type === 'textarea' && ['currentFocus', 'focusReason', 'challenges', 'coreValue'].includes(step.id);
  };

  const handleNext = async () => {
    if (!currentAnswer.trim() && currentStep !== steps.length - 1) return;

    // Stop voice recording if active
    if (isVoiceRecording) {
      stopVoiceRecording();
    }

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
    
    const responseMessage = step.responseMessage(currentAnswer, newResponses);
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
                  duration: 1000,
                });
              } catch (error) {
                console.error("Failed to save onboarding data:", error);
                toast({
                  title: "Saved locally",
                  description: "Onboarding data saved locally. Server sync will retry later.",
                  variant: "destructive",
                  duration: 1000,
                });
              } finally {
                setIsSaving(false);
              }
            }
            
            // Show analysis animation before completion
            setTimeout(() => {
              setShowAnalysisAnimation(true);
            }, 500);
          } else {
            // Move to next step - clear response first to prevent flashing
            setShowResponse(false);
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
      setCurrentAnswer(responses[steps[prevStep].id] || '');
    }
  };

  const renderInput = () => {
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
          <div className="space-y-3">
            <div className="relative">
              <Textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder={step.placeholder}
                className="w-full min-h-[100px] resize-none bg-background border-border text-foreground placeholder:text-muted-foreground"
                autoFocus
              />
              
              {/* Voice Controls for specific textarea steps */}
              {shouldShowVoiceControls() && isVoiceSupported && (
                <div className="absolute bottom-3 right-3 flex items-center gap-2">
                  {isVoiceRecording && (
                    <div className="flex items-center gap-2 px-2 py-1 bg-red-500/10 border border-red-500/20 rounded-md text-red-600 text-xs">
                      <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                      {formatRecordingTime(voiceRecordingTime)}
                    </div>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant={isVoiceRecording ? "destructive" : "outline"}
                    onClick={isVoiceRecording ? stopVoiceRecording : startVoiceRecording}
                    className="p-2"
                  >
                    {isVoiceRecording ? (
                      <Square className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              )}
            </div>
            
            {/* Voice transcription help text */}
            {shouldShowVoiceControls() && isVoiceSupported && (
              <p className="text-xs text-muted-foreground text-center">
                💬 Click the microphone to speak your response
              </p>
            )}
          </div>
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

  // Show analysis animation if triggered
  if (showAnalysisAnimation) {
    return (
      <DataAnalysisAnimation 
        onComplete={() => onComplete(responses)}
      />
    );
  }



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

      {/* Test auto-complete button for dev environment */}
      {isTestUser && currentStep === 0 && introComplete && (
        <div className="fixed top-4 right-4 z-50">
          <Button
            onClick={handleAutoComplete}
            variant="outline"
            size="sm"
            className="bg-yellow-500/10 border-yellow-500/30 text-yellow-600 hover:bg-yellow-500/20"
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Auto-completing...
              </>
            ) : (
              "🚀 Auto-complete (Test)"
            )}
          </Button>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl">
          {introComplete ? (
            /* Fixed height container to prevent shifting */
            <div className="min-h-[350px] flex flex-col">
              {/* Question/Response area - always in same position */}
              <div className="text-center mb-8">
                <div className="h-[120px] flex flex-col items-center justify-center text-center overflow-hidden">
                  <h1 className="text-xl md:text-2xl font-light text-foreground leading-relaxed max-w-4xl">
                    <AnimatePresence mode="wait">
                      {!showResponse ? (
                        <motion.div
                          key={`question-${currentStep}`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.3 }}
                          className="space-y-2"
                        >
                          <div className="relative flex flex-wrap justify-center items-center gap-x-1 leading-relaxed">
                            {displayedWords.map((word, index) => {
                              // Don't show empty or undefined words
                              if (!word) return null;
                              
                              // Calculate opacity based on distance from current word
                              const distanceFromCurrent = currentWordIndex - index;
                              const maxVisible = 12; // Show about 12 words at a time
                              
                              let opacity = 1;
                              if (distanceFromCurrent > maxVisible) {
                                opacity = 0; // Hide words that are too old
                              } else if (distanceFromCurrent > maxVisible - 4) {
                                // Fade out older words gradually
                                const fadeAmount = (distanceFromCurrent - (maxVisible - 4)) / 4;
                                opacity = Math.max(0.1, 1 - fadeAmount * 0.8);
                              }
                              
                              // Don't render if opacity is too low
                              if (opacity < 0.1) return null;
                              
                              return (
                                <motion.span
                                  key={index}
                                  initial={{ opacity: 0, x: 10 }}
                                  animate={{ 
                                    opacity: opacity,
                                    x: 0 
                                  }}
                                  transition={{ 
                                    duration: 0.2,
                                    opacity: { duration: 0.3 }
                                  }}
                                  style={{ opacity }}
                                  className="inline-block mr-1"
                                >
                                  {word}
                                  {index === currentWordIndex && !isTypingComplete && (
                                    <motion.span
                                      animate={{ opacity: [0, 1, 0] }}
                                      transition={{ duration: 1, repeat: Infinity }}
                                      className="ml-0.5"
                                    >
                                      |
                                    </motion.span>
                                  )}
                                </motion.span>
                              );
                            })}
                          </div>
                        </motion.div>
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
                  {!showResponse && step.subtitle && isTypingComplete && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.3 }}
                      className="text-sm text-muted-foreground mt-2"
                    >
                      {step.subtitle}
                    </motion.p>
                  )}
                </div>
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
                      <div className="relative">
                        {renderInput()}
                        
                        {/* Recommendation pills inline */}
                        {step.showRecommendations && recommendations.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="mt-3 space-y-2"
                          >
                            <p className="text-xs text-muted-foreground">Quick suggestions:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {recommendations.map((rec, index) => (
                                <button
                                  key={index}
                                  onClick={() => {
                                    if (step.singleSelection) {
                                      // For single selection questions, replace the answer
                                      setCurrentAnswer(rec);
                                    } else {
                                      // Add to existing answer with comma separation if needed
                                      const newValue = currentAnswer 
                                        ? currentAnswer.endsWith(', ') || currentAnswer.endsWith(',') 
                                          ? currentAnswer + rec
                                          : currentAnswer + ', ' + rec
                                        : rec;
                                      setCurrentAnswer(newValue);
                                    }
                                  }}
                                  className="px-3 py-1 bg-muted border border-border rounded-full text-xs text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                                >
                                  {rec}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </div>

                      {/* Next and Skip buttons */}
                      <div className="flex justify-center gap-4 pt-6">
                        {step.canSkip && (
                          <Button
                            variant="ghost"
                            onClick={handleSkip}
                            className="px-6"
                          >
                            Skip to journaling
                          </Button>
                        )}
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
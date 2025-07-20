import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Heart, ArrowRight, ArrowLeft, Sparkles, Loader2, Mic, Square } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import KnowledgeGraphVisualization from "@/components/knowledge-graph-visualization";
import { useToast } from "@/hooks/use-toast";
import DataAnalysisAnimation from "./data-analysis-animation";
import { useSpeechRecognition } from "@/lib/speech-api";
import logoImage from "@assets/ChatGPT Image Jul 12, 2025, 09_36_18 PM_1752555687239.png";

interface OnboardingData {
  name: string;
  pronouns: string;
  birthday: string;
  relationship: string;
  currentFocus: string;
  focusReason: string;
  challenges: string;
  goalSuccess: string;
  coreValue: string;
  journalingHabit: string;
  currentMood: string;
}

interface OnboardingSection {
  title: string;
  stepIds: string[];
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

interface OnboardingKnowledgeNode {
  type: 'GOAL' | 'FEAR' | 'VALUE' | 'HABIT' | 'FEELING' | 'ROLE' | 'DESIRE';
  label: string;
  description: string;
  confidence: number;
  source: string;
}

interface OnboardingKnowledgeRelationship {
  fromNode: string;
  toNode: string;
  type: 'supports' | 'conflicts_with' | 'linked_to' | 'derived_from' | 'triggered_by';
  strength: number;
  confidence: number;
  description: string;
}

interface OnboardingKnowledgeGraph {
  nodes: OnboardingKnowledgeNode[];
  relationships: OnboardingKnowledgeRelationship[];
  summary: string;
  insights: string[];
}

const sections: OnboardingSection[] = [
  {
    title: 'Getting to know you',
    stepIds: ['name', 'pronouns', 'birthday', 'relationship']
  },
  {
    title: 'Your Primary Goal',
    stepIds: ['currentFocus', 'focusReason', 'challenges', 'goalSuccess']
  },
  {
    title: 'Core Values',
    stepIds: ['coreValue']
  },
  {
    title: 'Current Habits',
    stepIds: ['journalingHabit', 'currentMood']
  }
];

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

function generateSuccessRecommendations(responses: OnboardingData): string[] {
  const goalValue = responses.currentFocus || '';
  const reasonValue = responses.focusReason || '';
  
  const goalLower = goalValue.toLowerCase();
  const reasonLower = reasonValue.toLowerCase();
  
  if (goalLower.includes('relationship') || goalLower.includes('love') || goalLower.includes('dating') || goalLower.includes('partner')) {
    return [
      "Feeling deeply connected and understood",
      "Having someone to share life's moments with",
      "Building a partnership based on trust and respect",
      "Creating meaningful memories together",
      "Feeling supported and valued in the relationship"
    ];
  } else if (goalLower.includes('fit') || goalLower.includes('health') || goalLower.includes('exercise')) {
    return [
      "Feeling energetic and strong every day",
      "Fitting into clothes that make me feel confident", 
      "Having stamina for activities I enjoy",
      "Seeing progress in strength or endurance"
    ];
  } else if (goalLower.includes('career') || goalLower.includes('job') || goalLower.includes('work')) {
    return [
      "Getting recognition for my contributions",
      "Feeling confident and competent at work",
      "Having better work-life balance",
      "Earning the income I deserve"
    ];
  } else if (goalLower.includes('learn') || goalLower.includes('skill') || goalLower.includes('education')) {
    return [
      "Mastering new skills that excite me",
      "Feeling confident in my abilities",
      "Opening up new opportunities",
      "Gaining knowledge that changes my perspective"
    ];
  } else if (reasonLower.includes('freedom') || reasonLower.includes('independent')) {
    return [
      "Having the freedom to make my own choices",
      "Being financially independent",
      "Living life on my own terms",
      "Not depending on others for my happiness"
    ];
  } else {
    return [
      "Feeling proud of how far I've come",
      "Having peace of mind about this area",
      "Celebrating meaningful progress",
      "Living authentically and confidently"
    ];
  }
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
    question: "What should I call you?",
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
    id: 'goalSuccess',
    question: "What will success look like when you achieve that goal?",
    placeholder: "Describe what success means to you...",
    type: 'textarea',
    showRecommendations: true,
    responseMessage: (answer) => {
      const lowerAnswer = answer.toLowerCase();
      if (lowerAnswer.includes('freedom') || lowerAnswer.includes('independent')) {
        return "Freedom is a beautiful vision. That independence will feel amazing.";
      } else if (lowerAnswer.includes('peace') || lowerAnswer.includes('calm') || lowerAnswer.includes('balance')) {
        return "Inner peace is precious. That tranquility will be worth the journey.";
      } else if (lowerAnswer.includes('proud') || lowerAnswer.includes('confident') || lowerAnswer.includes('accomplished')) {
        return "That sense of pride will be powerful. You're working toward something meaningful.";
      } else {
        return "Beautiful vision. Clarity on success helps guide every step.";
      }
    }
  },
  {
    id: 'coreValue',
    question: "Your values guide every decision— what 2–3 things matter most to you?",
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
    goalSuccess: '',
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
  const [displayedIntroText, setDisplayedIntroText] = useState('');
  const [isIntroTyping, setIsIntroTyping] = useState(false);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  
  // Knowledge graph state
  const [knowledgeGraph, setKnowledgeGraph] = useState<OnboardingKnowledgeGraph | null>(null);
  const [showKnowledgeVisualization, setShowKnowledgeVisualization] = useState(false);
  const [isExtractingKnowledge, setIsExtractingKnowledge] = useState(false);

  // Manan's intro sentences
  const introSentences = [
    "Hi there, I'm Manan—my name comes from the Sanskrit word for deep reflection.",
    "Think of me as your pocket coach. I help you capture your thoughts, map out what really matters, and send little nudges to keep you on track.",
    "I learn more about you everytime we talk so that I can better help you achieve your goals.",
    "Let's get to know each other more."
  ];
  const [showAutoComplete, setShowAutoComplete] = useState(false);
  const [showAnalysisAnimation, setShowAnalysisAnimation] = useState(false);
  const [showQuickFill, setShowQuickFill] = useState(false);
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

  const step = steps[currentStep];
  
  // Calculate current section and progress
  const getCurrentSection = () => {
    const currentStepId = step?.id;
    return sections.find(section => section.stepIds.includes(currentStepId as string));
  };
  
  const getSectionProgress = () => {
    const currentSection = getCurrentSection();
    if (!currentSection) return { sectionIndex: 0, sectionProgress: 0, overallProgress: 0 };
    
    const sectionIndex = sections.indexOf(currentSection);
    const stepIndexInSection = currentSection.stepIds.indexOf(step.id as string);
    const sectionProgress = ((stepIndexInSection + 1) / currentSection.stepIds.length) * 100;
    const overallProgress = ((currentStep + 1) / steps.length) * 100;
    
    return { sectionIndex, sectionProgress, overallProgress };
  };
  
  const { sectionIndex, sectionProgress, overallProgress } = getSectionProgress();
  const currentSection = getCurrentSection();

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
      goalSuccess: 'Having financial freedom and feeling confident in my abilities',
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

  // Intro animation effect - simplified and stable
  useEffect(() => {
    if (!showIntro) return;
    
    let currentTimeoutId: NodeJS.Timeout | null = null;
    let currentIntervalId: NodeJS.Timeout | null = null;
    let sentenceIndex = 0;
    
    const typeNextSentence = () => {
      if (sentenceIndex >= introSentences.length) {
        // All done, transition to onboarding
        currentTimeoutId = setTimeout(() => {
          setShowIntro(false);
          setIntroComplete(true);
        }, 1500);
        return;
      }
      
      const sentence = introSentences[sentenceIndex];
      setDisplayedIntroText('');
      setIsIntroTyping(true);
      
      let charIndex = 0;
      currentIntervalId = setInterval(() => {
        if (charIndex < sentence.length) {
          setDisplayedIntroText(sentence.slice(0, charIndex + 1));
          charIndex++;
        } else {
          // Sentence complete
          if (currentIntervalId) {
            clearInterval(currentIntervalId);
            currentIntervalId = null;
          }
          setIsIntroTyping(false);
          
          // Move to next sentence after pause
          sentenceIndex++;
          currentTimeoutId = setTimeout(typeNextSentence, 2000);
        }
      }, 50);
    };
    
    // Start typing after logo animation
    currentTimeoutId = setTimeout(typeNextSentence, 1800);
    
    return () => {
      if (currentTimeoutId) clearTimeout(currentTimeoutId);
      if (currentIntervalId) clearInterval(currentIntervalId);
    };
  }, [showIntro]);

  // Typing animation effect
  useEffect(() => {
    if (!step || !introComplete) return;
    
    setDisplayedText('');
    setIsTypingComplete(false);
    // Clear current answer to prevent showing filled data from previous answers
    setCurrentAnswer('');
    setShowResponse(false);
    
    // Generate recommendations if needed
    if (step.showRecommendations) {
      let recs = [];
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
      } else if (step.id === 'goalSuccess') {
        recs = generateSuccessRecommendations(responses);
      }
      setRecommendations(recs);
    } else {
      setRecommendations([]);
    }
    
    const text = step.question;
    let index = 0;
    
    const typeInterval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(prev => text.substring(0, index + 1));
        index++;
      } else {
        setIsTypingComplete(true);
        clearInterval(typeInterval);
      }
    }, 33); // Adjust typing speed here (slowed down by 10%)
    
    return () => clearInterval(typeInterval);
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
    return step?.type === 'textarea' && ['currentFocus', 'focusReason', 'challenges', 'goalSuccess', 'coreValue'].includes(step.id);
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
            
            // Show analysis animation immediately after completion
            setShowAnalysisAnimation(true);
          } else {
            // Check if we just completed a section BEFORE advancing step
            const currentSectionEnd = sections.find(section => {
              const sectionSteps = section.stepIds;
              const sectionEndIndex = steps.findIndex(s => s.id === sectionSteps[sectionSteps.length - 1]);
              return currentStep === sectionEndIndex;
            });

            // If this was end of a section, extract knowledge and DON'T advance step yet
            if (currentSectionEnd && saveToServer) {
              console.log(`Completed section: ${currentSectionEnd.title}`);
              setShowResponse(false);
              // Hide the current step content immediately when starting extraction
              setShowKnowledgeVisualization(true);
              extractSectionKnowledge(currentSectionEnd.title, newResponses);
              // Step advancement will happen when user clicks Continue in visualization
            } else {
              // Normal step advancement - no section completed
              const nextStep = currentStep + 1;
              setShowResponse(false);
              setCurrentStep(nextStep);
            }
          }
        }, 1500);
      }
    }, 40);
  };

  // Function to extract knowledge from completed section
  const extractSectionKnowledge = async (sectionName: string, sectionData: OnboardingData) => {
    try {
      console.log(`Starting knowledge extraction for section: ${sectionName}`);
      setIsExtractingKnowledge(true);
      setShowKnowledgeVisualization(true);
      
      const apiResponse = await apiRequest("POST", "/api/onboarding/extract-knowledge", {
        sectionName,
        sectionData,
        existingGraph: knowledgeGraph
      });
      
      const response = await apiResponse.json();
      
      console.log(`Knowledge extraction response:`, JSON.stringify(response, null, 2));
      console.log(`Response type:`, typeof response);
      console.log(`Response keys:`, Object.keys(response || {}));
      console.log(`Response.nodes:`, response?.nodes);
      console.log(`Is response.nodes array?:`, Array.isArray(response?.nodes));
      
      if (response && response.nodes && Array.isArray(response.nodes) && response.nodes.length > 0) {
        setKnowledgeGraph(response as OnboardingKnowledgeGraph);
        console.log(`Updated knowledge graph with ${response.nodes.length} nodes`);
        
        // Show visualization until user clicks Next
        console.log("Showing goal map visualization - user must click Next to continue");
      } else {
        console.log("No insights discovered, showing fallback visualization");
        // Show fallback visualization even without insights
        setKnowledgeGraph({
          nodes: [],
          relationships: [],
          summary: "Analysis in progress...",
          insights: ["I'm still learning about your goals and values", "More insights will appear as you continue"]
        });
      }
    } catch (error) {
      console.error("Failed to extract knowledge:", error);
      setIsExtractingKnowledge(false);
      // Show fallback visualization even on error
      setKnowledgeGraph({
        nodes: [],
        relationships: [],
        summary: "Analysis temporarily unavailable",
        insights: ["I'm working on understanding your goals better", "Let's continue with your journey"]
      });
    } finally {
      setIsExtractingKnowledge(false);
    }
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

  // Quick fill presets for testing
  const fillPresets = {
    section1: {
      name: 'Alex',
      currentFocus: 'Career growth',
      focusReason: 'I want to advance in my career and feel more fulfilled at work',
      challenges: 'Time management and lack of confidence in networking'
    },
    section2: {
      goalSuccess: 'Getting promoted to a senior role and having better work-life balance'
    },
    section3: {
      coreValue: 'Growth, authenticity, and helping others'
    },
    section4: {
      journalingHabit: 'Few Times a Week',
      currentMood: '😊 Hopeful'
    }
  };

  const handleQuickFill = (sectionLevel: string) => {
    let newResponses = { ...responses };
    
    if (sectionLevel === 'section1') {
      newResponses = { ...newResponses, ...fillPresets.section1 };
      setCurrentStep(3); // Jump to end of section 1
    } else if (sectionLevel === 'section2') {
      newResponses = { ...newResponses, ...fillPresets.section1, ...fillPresets.section2 };
      setCurrentStep(4); // Jump to end of section 2
    } else if (sectionLevel === 'section3') {
      newResponses = { ...newResponses, ...fillPresets.section1, ...fillPresets.section2, ...fillPresets.section3 };
      setCurrentStep(5); // Jump to end of section 3
    } else if (sectionLevel === 'all') {
      newResponses = { 
        ...newResponses, 
        ...fillPresets.section1, 
        ...fillPresets.section2, 
        ...fillPresets.section3, 
        ...fillPresets.section4 
      };
      setCurrentStep(steps.length - 1); // Jump to last step
    }
    
    setResponses(newResponses);
    setShowQuickFill(false);
    setShowIntro(false);
    setIntroComplete(true);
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
    <>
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
          className="flex items-center justify-center"
          initial={showIntro ? { scale: 3, x: 0, y: 200 } : false}
          animate={showIntro ? { scale: 1, x: 0, y: 0 } : { scale: 1, x: 0, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <img 
            src={logoImage} 
            alt="Manan" 
            className="w-12 h-12 object-contain"
          />
        </motion.div>
        <div className="w-16 flex justify-end">
          {isTestUser && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowQuickFill(!showQuickFill)}
              className="text-muted-foreground hover:text-foreground text-xs"
            >
              Quick Fill
            </Button>
          )}
        </div>
      </div>

      {/* Section progress indicator - only show after intro */}
      {introComplete && (
        <motion.div 
          className="px-6 mb-8 opacity-50"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 0.5, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <div className="flex items-center justify-center">
            {sections.map((section, index) => {
              // Calculate how much of this section is filled based on current step
              const stepIndexInSection = currentStep - sections.slice(0, index).reduce((sum, s) => sum + s.stepIds.length, 0);
              const sectionFillPercentage = index < sectionIndex ? 100 : 
                                          index === sectionIndex ? Math.max(0, (stepIndexInSection / section.stepIds.length) * 100) : 0;
              
              return (
                <div key={section.title} className="flex items-center">
                  {/* Step circle */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-500 relative overflow-hidden ${
                        index < sectionIndex
                          ? 'bg-purple-600 border-purple-600 text-white'
                          : index === sectionIndex
                          ? 'border-purple-600/80 bg-gray-800 text-purple-400'
                          : 'border-gray-600/60 bg-gray-800/70 text-gray-400/80'
                      }`}
                    >
                      {/* Animated fill for current section */}
                      {index === sectionIndex && (
                        <div 
                          className="absolute inset-0 bg-purple-600/40 transition-all duration-500 ease-out"
                          style={{ 
                            clipPath: `inset(${100 - sectionFillPercentage}% 0 0 0)` 
                          }}
                        />
                      )}
                      
                      {index < sectionIndex ? (
                        <svg className="w-4 h-4 relative z-10" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      ) : (
                        <span className="text-sm font-medium relative z-10">{index + 1}</span>
                      )}
                    </div>
                    <div className="mt-2 text-center">
                      <p className={`text-xs font-medium ${
                        index === sectionIndex ? 'text-purple-400' : 'text-gray-400/80'
                      }`}>
                        {section.title}
                      </p>
                    </div>
                  </div>
                  
                  {/* Connecting line with progress fill */}
                  {index < sections.length - 1 && (
                    <div className="w-16 h-0.5 mx-4 bg-gray-600/60 relative">
                      <div
                        className="h-full bg-purple-600/80 transition-all duration-500"
                        style={{ 
                          width: index < sectionIndex ? '100%' : 
                                 index === sectionIndex ? `${sectionFillPercentage}%` : '0%'
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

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
      <div className="flex-1 flex items-center justify-center p-6 relative">

        <div className="w-full max-w-2xl">
          {showIntro ? (
            /* Intro animation screen */
            <div className="text-center">
              <div className="h-[350px] flex flex-col justify-start pt-16">
                <div className="flex-1 flex items-center justify-center">
                  <motion.h1 
                    className="text-3xl md:text-4xl font-light text-foreground leading-relaxed max-w-3xl px-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5 }}
                  >
                    {displayedIntroText}
                    {isIntroTyping && (
                      <motion.span
                        animate={{ opacity: [0, 1, 0] }}
                        transition={{ duration: 1, repeat: Infinity }}
                        className="ml-1"
                      >
                        |
                      </motion.span>
                    )}
                  </motion.h1>
                </div>
              </div>
            </div>
          ) : introComplete ? (
            /* Main onboarding content */
            <div className="space-y-6">
              {/* In-place Goal Understanding Visualization */}
              <AnimatePresence>
                {showKnowledgeVisualization && knowledgeGraph && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className="w-full"
                  >
                    <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 backdrop-blur-sm border border-purple-300/30 rounded-xl p-6">
                      <div className="text-center mb-6">
                        <h3 className="text-xl font-semibold text-foreground mb-2">
                          {isExtractingKnowledge ? (currentStep <= 3 ? "Understanding Your Goals..." : "Updating my understanding of you...") : "Your Goal Map"}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {isExtractingKnowledge 
                            ? "I'm connecting your values, aspirations, and challenges"
                            : `Mapped ${knowledgeGraph.nodes.length} key insights about what drives you`
                          }
                        </p>
                      </div>

                      {/* What I've learned section - moved to top */}
                      {!isExtractingKnowledge && knowledgeGraph?.insights && knowledgeGraph.insights.length > 0 && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3 }}
                          className="mb-6 p-4 bg-white/5 backdrop-blur-sm rounded-lg border border-white/10"
                        >
                          <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center">
                            <span className="w-2 h-2 rounded-full bg-purple-400 mr-2"></span>
                            What I've learned about you:
                          </h4>
                          <div className="text-sm text-muted-foreground space-y-2">
                            {knowledgeGraph.insights.slice(0, 3).map((insight, index) => (
                              <motion.p 
                                key={index} 
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.5 + index * 0.2 }}
                                className="flex items-start leading-relaxed"
                              >
                                <span className="text-purple-400 mr-3 mt-1">•</span>
                                {insight}
                              </motion.p>
                            ))}
                          </div>
                        </motion.div>
                      )}
                      
                      <div className="relative min-h-[250px] flex items-center justify-center">
                        {isExtractingKnowledge ? (
                          <div className="text-center">
                            {/* Neural network animation matching the final onboarding animation */}
                            <div className="relative mb-6">
                              <div className="w-32 h-32 mx-auto relative">
                                {/* Outer rings */}
                                <div className="absolute inset-0 rounded-full border-2 border-purple-300/40 animate-pulse" />
                                <div className="absolute inset-3 rounded-full border-2 border-purple-400/60 animate-ping" 
                                     style={{ animationDelay: '0.3s' }} />
                                <div className="absolute inset-6 rounded-full border-2 border-purple-500/80 animate-pulse" 
                                     style={{ animationDelay: '0.6s' }} />
                                <div className="absolute inset-9 rounded-full bg-gradient-to-r from-purple-500/30 to-blue-500/30 animate-pulse" 
                                     style={{ animationDelay: '0.9s' }} />
                                
                                {/* Connecting lines */}
                                <div className="absolute top-1/2 left-1/2 w-24 h-0.5 bg-purple-400/50 -translate-x-1/2 -translate-y-1/2 rotate-45 animate-pulse" 
                                     style={{ animationDelay: '1.2s' }} />
                                <div className="absolute top-1/2 left-1/2 w-24 h-0.5 bg-purple-400/50 -translate-x-1/2 -translate-y-1/2 -rotate-45 animate-pulse" 
                                     style={{ animationDelay: '1.5s' }} />
                              </div>
                            </div>
                            <p className="text-sm text-muted-foreground">Analyzing how your thoughts connect...</p>
                          </div>
                        ) : (
                          <div className="w-full">
                            <KnowledgeGraphVisualization 
                              nodes={knowledgeGraph?.nodes || []}
                              relationships={knowledgeGraph?.relationships || []}
                              insights={knowledgeGraph?.insights || []}
                              width={500}
                              height={250}
                              showLabels={true}
                              simplified={false}
                            />
                            
                            {/* Summary below visualization */}
                            {knowledgeGraph?.summary && (
                              <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 }}
                                className="text-center mt-4"
                              >
                                <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                                  {knowledgeGraph.summary}
                                </p>
                              </motion.div>
                            )}
                            
                            {/* Next button to continue after viewing goal map */}
                            <motion.div 
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 1.0 }}
                              className="mt-6 text-center"
                            >
                              <Button
                                onClick={() => {
                                  setShowKnowledgeVisualization(false);
                                  // Now advance to next step after viewing goal map
                                  if (currentStep < steps.length - 1) {
                                    setCurrentStep(currentStep + 1);
                                  }
                                }}
                                className="px-6 py-2"
                              >
                                Continue
                                <ArrowRight className="h-4 w-4 ml-2" />
                              </Button>
                            </motion.div>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Fixed height container for question/response */}
              <div className="h-[350px] flex flex-col">
                {/* Question/Response area - always in same position */}
                <div className="text-center mb-8">
                <div className="h-[140px] flex flex-col items-center justify-center text-center">
                  <h1 className="text-3xl md:text-4xl font-light text-foreground leading-relaxed">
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
            </div>
          ) : null}
        </div>
      </div>

      {/* Quick Fill Modal */}
        {showQuickFill && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-card border border-border rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold mb-4">Quick Fill Options</h3>
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleQuickFill('section1')}
                >
                  Fill Section 1 (Getting to know you)
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleQuickFill('section2')}
                >
                  Fill through Section 2 (Your Primary Goal)
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleQuickFill('section3')}
                >
                  Fill through Section 3 (Core Values)
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleQuickFill('all')}
                >
                  Fill All Sections
                </Button>
              </div>
              <Button
                variant="ghost"
                className="w-full mt-4"
                onClick={() => setShowQuickFill(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
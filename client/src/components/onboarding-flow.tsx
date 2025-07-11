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

// Helper functions
function getZodiacSign(birthday: string): string {
  if (!birthday) return '';
  
  const date = new Date(birthday);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'Aries';
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'Taurus';
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'Gemini';
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'Cancer';
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'Leo';
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'Virgo';
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'Libra';
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'Scorpio';
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'Sagittarius';
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'Capricorn';
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'Aquarius';
  if ((month === 2 && day >= 19) || (month === 3 && day <= 20)) return 'Pisces';
  
  return '';
}

function getBirthdayTimingMessage(birthday: string): string {
  if (!birthday) return '';
  
  const today = new Date();
  const birthDate = new Date(birthday);
  const thisYear = today.getFullYear();
  
  // Set this year's birthday
  const thisYearBirthday = new Date(thisYear, birthDate.getMonth(), birthDate.getDate());
  
  // If birthday already passed this year, check next year's
  if (thisYearBirthday < today) {
    thisYearBirthday.setFullYear(thisYear + 1);
  }
  
  const diffTime = thisYearBirthday.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  // Check if birthday was recent (within last 30 days)
  const lastBirthday = new Date(thisYear, birthDate.getMonth(), birthDate.getDate());
  if (lastBirthday > today) {
    lastBirthday.setFullYear(thisYear - 1);
  }
  const daysSinceLastBirthday = Math.floor((today.getTime() - lastBirthday.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysSinceLastBirthday <= 7) {
    return "Happy belated birthday! Hope you had an amazing celebration!";
  } else if (daysSinceLastBirthday <= 30) {
    return "Hope you had a wonderful birthday recently!";
  } else if (diffDays <= 7) {
    return "Your birthday is coming up soon - how exciting!";
  } else if (diffDays <= 30) {
    return "Your birthday is just around the corner!";
  }
  
  return '';
}

function getZodiacTraits(sign: string): string {
  const traits = {
    'Aries': "Your Aries energy brings natural leadership and passion to everything you do!",
    'Taurus': "That Taurus determination and love for beautiful things really shows in your thoughtful nature!",
    'Gemini': "Your Gemini curiosity and adaptability make you such an interesting person to know!",
    'Cancer': "Your Cancer intuition and caring heart bring so much depth to your relationships!",
    'Leo': "That Leo confidence and warmth naturally draws people to you!",
    'Virgo': "Your Virgo attention to detail and desire to help others is truly admirable!",
    'Libra': "Your Libra sense of balance and harmony creates such peaceful energy around you!",
    'Scorpio': "That Scorpio intensity and emotional depth make your insights incredibly valuable!",
    'Sagittarius': "Your Sagittarius adventure-seeking spirit and optimism are truly inspiring!",
    'Capricorn': "Your Capricorn ambition and practical wisdom help you achieve amazing things!",
    'Aquarius': "That Aquarius innovation and humanitarian spirit make you a true visionary!",
    'Pisces': "Your Pisces creativity and empathy bring such beautiful perspectives to life!"
  };
  
  return traits[sign] || '';
}

function generateFocusRecommendations(responses: OnboardingData): string[] {
  const recommendations = [];
  const age = responses.birthday ? new Date().getFullYear() - new Date(responses.birthday).getFullYear() : 0;
  
  // Based on relationship status
  if (responses.relationship === 'Single') {
    recommendations.push('Personal growth and self-discovery');
    recommendations.push('Building meaningful friendships');
  } else if (responses.relationship === 'In a Relationship') {
    recommendations.push('Strengthening my current relationship');
    recommendations.push('Balancing personal goals with partnership');
  } else if (responses.relationship === 'Married') {
    recommendations.push('Deepening intimacy and connection');
    recommendations.push('Planning our future together');
  }
  
  // Based on age ranges
  if (age >= 18 && age <= 25) {
    recommendations.push('Career development and education');
    recommendations.push('Financial independence');
  } else if (age >= 26 && age <= 35) {
    recommendations.push('Advancing my career');
    recommendations.push('Health and wellness habits');
  } else if (age >= 36 && age <= 50) {
    recommendations.push('Work-life balance');
    recommendations.push('Family and home priorities');
  } else if (age > 50) {
    recommendations.push('Personal fulfillment and legacy');
    recommendations.push('Health and longevity');
  }
  
  // General options that work for everyone
  const general = [
    'Mental health and mindfulness',
    'Creative pursuits and hobbies',
    'Physical fitness and wellness',
    'Learning new skills',
    'Financial planning and security',
    'Travel and new experiences'
  ];
  
  // Add general options that aren't already included
  general.forEach(option => {
    if (recommendations.length < 3 && !recommendations.includes(option)) {
      recommendations.push(option);
    }
  });
  
  return recommendations.slice(0, 3);
}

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
  responseMessage: (answer: string, responses?: OnboardingData) => string;
  showRecommendations?: boolean;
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
    responseMessage: (answer) => {
      const zodiac = getZodiacSign(answer);
      const timingMessage = getBirthdayTimingMessage(answer);
      const zodiacTraits = getZodiacTraits(zodiac);
      
      let message = `A ${zodiac}! ${zodiacTraits}`;
      if (timingMessage) {
        message += ` ${timingMessage}`;
      }
      return message;
    }
  },
  {
    id: 'relationship',
    question: "Relationships shape your world. Are you in one?",
    placeholder: "Select relationship status",
    type: 'select',
    options: ['Single', 'In a Relationship', 'Married', 'It\'s Complicated', 'Prefer Not to Say'],
    responseMessage: (answer) => {
      switch(answer) {
        case 'Single':
          return "Being single is a powerful time for self-discovery and growth. You have such freedom to explore who you're becoming!";
        case 'In a Relationship':
          return "Relationships are beautiful journeys of growth together. It's wonderful that you're building something meaningful with someone!";
        case 'Married':
          return "Marriage is such a deep commitment and partnership. The journey of growing together through all of life's seasons is really special.";
        case 'It\'s Complicated':
          return "Life and relationships can be complex - that's completely normal. Sometimes the most growth happens in those uncertain spaces.";
        case 'Prefer Not to Say':
          return "I appreciate you sharing what you're comfortable with. Your privacy matters.";
        default:
          return "Relationships are such an important part of life.";
      }
    }
  },
  {
    id: 'currentFocus',
    question: "What are you most focused on right now? Let's anchor around what matters most.",
    placeholder: "Career growth, health, relationships, learning...",
    type: 'textarea',
    showRecommendations: true,
    responseMessage: (answer, responses) => {
      const lowerAnswer = answer.toLowerCase();
      if (lowerAnswer.includes('career') || lowerAnswer.includes('work') || lowerAnswer.includes('job')) {
        return "Career growth is such an important investment in your future. It's exciting that you're taking charge of your professional development!";
      } else if (lowerAnswer.includes('health') || lowerAnswer.includes('fitness') || lowerAnswer.includes('wellness')) {
        return "Your health is your foundation for everything else. It's wonderful that you're prioritizing taking care of yourself!";
      } else if (lowerAnswer.includes('relationship') || lowerAnswer.includes('family') || lowerAnswer.includes('love')) {
        return "Relationships are where life's deepest meaning often lives. Investing in the people you care about is so valuable.";
      } else if (lowerAnswer.includes('learning') || lowerAnswer.includes('education') || lowerAnswer.includes('skill')) {
        return "A curious mind is such a gift! Continuous learning keeps life exciting and opens up so many possibilities.";
      } else if (lowerAnswer.includes('personal') || lowerAnswer.includes('growth') || lowerAnswer.includes('self')) {
        return "Personal growth is the most important work we can do. It's beautiful that you're committed to becoming your best self.";
      } else {
        return "That sounds really meaningful to you. Having clarity on what matters most is such a powerful foundation.";
      }
    }
  },
  {
    id: 'focusReason',
    question: "Why does this matter so much to you? Knowing the 'why' helps me support your deeper drive.",
    placeholder: "Share what motivates you...",
    type: 'textarea',
    responseMessage: (answer) => {
      const lowerAnswer = answer.toLowerCase();
      if (lowerAnswer.includes('family') || lowerAnswer.includes('loved ones') || lowerAnswer.includes('children')) {
        return "Family can be such a powerful motivator. The love we have for those close to us often brings out our best efforts and strongest dedication.";
      } else if (lowerAnswer.includes('future') || lowerAnswer.includes('tomorrow') || lowerAnswer.includes('legacy')) {
        return "Building for the future shows such wisdom and foresight. It's beautiful that you're thinking beyond today to create something lasting.";
      } else if (lowerAnswer.includes('happiness') || lowerAnswer.includes('fulfillment') || lowerAnswer.includes('joy')) {
        return "The pursuit of genuine happiness and fulfillment is one of life's most worthwhile endeavors. Your self-awareness about what brings you joy is inspiring.";
      } else {
        return "I can feel how meaningful this is for you. Your deeper motivation will be what keeps you moving forward when things get challenging.";
      }
    }
  },
  {
    id: 'challenges',
    question: "What's holding you back or getting in your way? I coach best when I know what's in your way.",
    placeholder: "Fear, time, resources, habits...",
    type: 'textarea',
    responseMessage: (answer) => {
      const lowerAnswer = answer.toLowerCase();
      if (lowerAnswer.includes('time') || lowerAnswer.includes('busy') || lowerAnswer.includes('schedule')) {
        return "Time is our most precious resource, and it can feel like there's never enough. Small, consistent steps can create meaningful progress even with a busy schedule.";
      } else if (lowerAnswer.includes('fear') || lowerAnswer.includes('anxiety') || lowerAnswer.includes('scared')) {
        return "Fear is such a natural human response, especially when we're pursuing something important. Acknowledging it takes courage, and you're already showing that.";
      } else if (lowerAnswer.includes('motivation') || lowerAnswer.includes('discipline') || lowerAnswer.includes('procrastination')) {
        return "Motivation comes and goes, but building systems and habits can carry you forward. You're already taking a positive step by being here.";
      } else {
        return "Thanks for being honest about that. Recognizing what's in your way is actually the first step toward finding solutions.";
      }
    }
  },
  {
    id: 'coreValue',
    question: "What's one value you really live by? Your values guide everything.",
    placeholder: "Authenticity, kindness, growth...",
    type: 'input',
    responseMessage: (answer) => {
      const lowerAnswer = answer.toLowerCase();
      if (lowerAnswer.includes('authentic') || lowerAnswer.includes('genuine') || lowerAnswer.includes('honest')) {
        return "Authenticity is such a beautiful value to live by. In a world that often encourages masks, choosing to be genuine takes real courage.";
      } else if (lowerAnswer.includes('kind') || lowerAnswer.includes('compassion') || lowerAnswer.includes('love')) {
        return "Kindness and compassion make the world a better place. Your commitment to treating others with care is truly meaningful.";
      } else if (lowerAnswer.includes('growth') || lowerAnswer.includes('learning') || lowerAnswer.includes('development')) {
        return "A commitment to growth means you see life as a continuous journey of becoming. That mindset will take you to incredible places.";
      } else {
        return "That's a beautiful value to live by. Your values are like your internal compass, guiding you toward choices that feel right.";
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
          return "A daily practice shows incredible commitment to self-reflection! That consistency is going to serve you so well as we work together.";
        case 'Few Times a Week':
        case 'Weekly':
          return "Regular reflection is a wonderful rhythm. It gives you time to process experiences while keeping insights fresh.";
        case 'Monthly':
          return "Monthly reflection gives you great perspective on longer patterns and trends. Quality over quantity with your reflection time.";
        case 'When I\'m Stressed':
          return "Turning to reflection during challenging times shows great emotional awareness. It's a healthy way to process when you need clarity most.";
        case 'Rarely':
        case 'Never':
          return "Starting a reflection practice can feel new, but don't worry - there's no wrong way to begin. We'll find a rhythm that works naturally for you.";
        default:
          return "Perfect — I'll tune into that rhythm.";
      }
    }
  },
  {
    id: 'currentMood',
    question: "How are you feeling right now? A quick vibe check helps me tune in. (optional)",
    placeholder: "Excited, overwhelmed, hopeful...",
    type: 'input',
    responseMessage: (answer, responses) => {
      const lowerAnswer = answer.toLowerCase();
      const name = responses?.name || 'friend';
      if (lowerAnswer.includes('excited') || lowerAnswer.includes('energized') || lowerAnswer.includes('motivated')) {
        return `I can feel your energy, ${name}! That excitement is going to fuel some incredible growth and discoveries ahead.`;
      } else if (lowerAnswer.includes('nervous') || lowerAnswer.includes('anxious') || lowerAnswer.includes('overwhelmed')) {
        return `It's completely natural to feel that way about starting something new, ${name}. Those feelings often mean you're about to do something meaningful and brave.`;
      } else if (lowerAnswer.includes('hopeful') || lowerAnswer.includes('optimistic') || lowerAnswer.includes('positive')) {
        return `Hope is such a beautiful energy to carry forward, ${name}. That optimism will be a guiding light as you explore and grow.`;
      } else {
        return `Thanks for letting me know where you're at, ${name}. Whatever you're experiencing right now is valid, and I'm honored to be part of your journey.`;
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
  const [responseText, setResponseText] = useState('');
  const [isResponseTyping, setIsResponseTyping] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [introComplete, setIntroComplete] = useState(false);
  const [recommendations, setRecommendations] = useState<string[]>([]);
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
    
    // Generate recommendations if needed
    if (step.showRecommendations) {
      const recs = generateFocusRecommendations(responses);
      setRecommendations(recs);
    } else {
      setRecommendations([]);
    }
    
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
  }, [currentStep, introComplete, responses]);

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

                      {/* Recommendation pills */}
                      {step.showRecommendations && recommendations.length > 0 && !currentAnswer && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3 }}
                          className="space-y-3"
                        >
                          <p className="text-sm text-muted-foreground text-center">Or try one of these:</p>
                          <div className="flex flex-wrap gap-2 justify-center">
                            {recommendations.map((rec, index) => (
                              <button
                                key={index}
                                onClick={() => setCurrentAnswer(rec)}
                                className="px-4 py-2 bg-card border border-border rounded-full text-sm text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                              >
                                {rec}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}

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
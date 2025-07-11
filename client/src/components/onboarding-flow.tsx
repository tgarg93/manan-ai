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
  const relationship = responses.relationship?.toLowerCase() || '';
  const name = responses.name || '';
  const pronouns = responses.pronouns?.toLowerCase() || '';
  
  // Priority recommendations based on relationship + age combination
  if (relationship.includes('married')) {
    if (age >= 25 && age <= 40) {
      recommendations.push('Starting or growing our family');
      recommendations.push('Building wealth together');
    } else if (age > 40) {
      recommendations.push('Deepening our partnership');
      recommendations.push('Planning for retirement');
    } else {
      recommendations.push('Building a strong foundation');
      recommendations.push('Shared adventures and experiences');
    }
  } else if (relationship.includes('relationship')) {
    if (age >= 25 && age <= 35) {
      recommendations.push('Relationship growth and commitment');
      recommendations.push('Balancing independence and partnership');
    } else {
      recommendations.push('Deepening emotional connection');
      recommendations.push('Navigating future decisions together');
    }
  } else if (relationship.includes('single')) {
    if (age >= 18 && age <= 30) {
      recommendations.push('Personal growth and self-discovery');
      recommendations.push('Building meaningful friendships');
    } else if (age >= 31 && age <= 45) {
      recommendations.push('Career advancement and leadership');
      recommendations.push('Health and wellness optimization');
    } else {
      recommendations.push('Personal fulfillment and purpose');
      recommendations.push('Mentoring and giving back');
    }
  }
  
  // Age-specific priorities (fill remaining slots)
  if (age >= 18 && age <= 25) {
    if (!recommendations.some(r => r.includes('career') || r.includes('financial'))) {
      recommendations.push('Career exploration and development');
    }
    if (!recommendations.some(r => r.includes('financial') || r.includes('money'))) {
      recommendations.push('Financial literacy and independence');
    }
  } else if (age >= 26 && age <= 35) {
    if (!recommendations.some(r => r.includes('career') || r.includes('professional'))) {
      recommendations.push('Professional growth and expertise');
    }
    if (!recommendations.some(r => r.includes('health') || r.includes('fitness'))) {
      recommendations.push('Establishing healthy habits');
    }
  } else if (age >= 36 && age <= 50) {
    if (!recommendations.some(r => r.includes('balance') || r.includes('family'))) {
      recommendations.push('Work-life balance mastery');
    }
    if (!recommendations.some(r => r.includes('legacy') || r.includes('impact'))) {
      recommendations.push('Creating lasting impact');
    }
  } else if (age > 50) {
    if (!recommendations.some(r => r.includes('health') || r.includes('longevity'))) {
      recommendations.push('Health and longevity');
    }
    if (!recommendations.some(r => r.includes('wisdom') || r.includes('mentoring'))) {
      recommendations.push('Sharing wisdom and mentoring');
    }
  }
  
  // Universal options to fill remaining slots
  const universalOptions = [
    'Mental wellness and mindfulness',
    'Creative expression and artistry',
    'Physical fitness and vitality',
    'Learning new skills and knowledge',
    'Travel and cultural experiences',
    'Community involvement and service',
    'Spiritual growth and meaning',
    'Home and environment optimization'
  ];
  
  // Add unique options until we have 5
  universalOptions.forEach(option => {
    if (recommendations.length < 5 && !recommendations.some(existing => 
      existing.toLowerCase().includes(option.split(' ')[0].toLowerCase())
    )) {
      recommendations.push(option);
    }
  });
  
  return recommendations.slice(0, 5);
}

function generateReasonRecommendations(responses: OnboardingData): string[] {
  const focus = responses.currentFocus?.toLowerCase() || '';
  const recommendations = [];
  
  if (focus.includes('career') || focus.includes('work')) {
    recommendations.push('Financial security for my family');
    recommendations.push('Professional recognition and respect');
    recommendations.push('Making a meaningful impact');
    recommendations.push('Personal fulfillment through achievement');
    recommendations.push('Building a better future');
  } else if (focus.includes('health') || focus.includes('fitness') || focus.includes('wellness')) {
    recommendations.push('Being present for loved ones');
    recommendations.push('Feeling confident in my body');
    recommendations.push('Setting a good example');
    recommendations.push('Living a long, vibrant life');
    recommendations.push('Having energy for what matters');
  } else if (focus.includes('relationship') || focus.includes('family') || focus.includes('love')) {
    recommendations.push('Creating lasting memories');
    recommendations.push('Building deeper connections');
    recommendations.push('Being the partner/parent I want to be');
    recommendations.push('Sharing life with someone special');
    recommendations.push('Growing together through challenges');
  } else if (focus.includes('learning') || focus.includes('growth') || focus.includes('development')) {
    recommendations.push('Becoming the best version of myself');
    recommendations.push('Staying curious and engaged');
    recommendations.push('Opening new opportunities');
    recommendations.push('Personal satisfaction from progress');
    recommendations.push('Keeping my mind sharp');
  } else if (focus.includes('creative') || focus.includes('art') || focus.includes('expression')) {
    recommendations.push('Expressing my authentic self');
    recommendations.push('Bringing beauty into the world');
    recommendations.push('Processing emotions creatively');
    recommendations.push('Connecting with others through art');
    recommendations.push('Leaving something meaningful behind');
  } else {
    recommendations.push('Living authentically');
    recommendations.push('Creating positive change');
    recommendations.push('Personal happiness and peace');
    recommendations.push('Making a difference');
    recommendations.push('Proving I can overcome challenges');
  }
  
  return recommendations.slice(0, 5);
}

function generateChallengesRecommendations(responses: OnboardingData): string[] {
  const age = responses.birthday ? new Date().getFullYear() - new Date(responses.birthday).getFullYear() : 0;
  const relationship = responses.relationship?.toLowerCase() || '';
  const focus = responses.currentFocus?.toLowerCase() || '';
  
  const recommendations = [];
  
  // Focus-specific challenges (most relevant first)
  if (focus.includes('career') || focus.includes('work')) {
    recommendations.push('Work-life balance struggles');
    recommendations.push('Imposter syndrome');
    recommendations.push('Office politics and competition');
    recommendations.push('Skill gaps or learning curve');
    recommendations.push('Job market uncertainty');
  } else if (focus.includes('health') || focus.includes('fitness') || focus.includes('wellness')) {
    recommendations.push('Finding time to exercise');
    recommendations.push('Staying motivated consistently');
    recommendations.push('Unhealthy habits to break');
    recommendations.push('Physical limitations or injuries');
    recommendations.push('Social pressure around food/body');
  } else if (focus.includes('relationship') || focus.includes('family') || focus.includes('love')) {
    recommendations.push('Communication difficulties');
    recommendations.push('Making time for connection');
    recommendations.push('Balancing independence and togetherness');
    recommendations.push('Past relationship baggage');
    recommendations.push('Different life goals or values');
  } else if (focus.includes('learning') || focus.includes('growth') || focus.includes('development')) {
    recommendations.push('Information overwhelm');
    recommendations.push('Lack of structured learning time');
    recommendations.push('Self-discipline challenges');
    recommendations.push('Applying knowledge practically');
    recommendations.push('Choosing what to focus on');
  } else {
    // Age-based challenges when focus is unclear
    if (age >= 18 && age <= 25) {
      recommendations.push('Financial constraints');
      recommendations.push('Figuring out my direction');
      recommendations.push('Social pressures and expectations');
      recommendations.push('Building confidence');
      recommendations.push('Fear of making wrong choices');
    } else if (age >= 26 && age <= 35) {
      recommendations.push('Too many competing priorities');
      recommendations.push('Career vs personal life balance');
      recommendations.push('Financial responsibilities growing');
      recommendations.push('Comparison with peers');
      recommendations.push('Time management struggles');
    } else if (age > 35) {
      recommendations.push('Energy levels declining');
      recommendations.push('Family and work obligations');
      recommendations.push('Feeling stuck in routines');
      recommendations.push('Health concerns emerging');
      recommendations.push('Questioning life choices');
    } else {
      recommendations.push('Procrastination');
      recommendations.push('Self-doubt');
      recommendations.push('Time management');
      recommendations.push('Lack of motivation');
      recommendations.push('Fear of failure');
    }
  }
  
  return recommendations.slice(0, 5);
}

function generateValuesRecommendations(responses: OnboardingData): string[] {
  const focus = responses.currentFocus?.toLowerCase() || '';
  const relationship = responses.relationship?.toLowerCase() || '';
  const recommendations = [];
  
  // Context-based values (prioritize based on their responses)
  if (focus.includes('family') || relationship.includes('married') || relationship.includes('relationship')) {
    recommendations.push('Love');
    recommendations.push('Family');
    recommendations.push('Loyalty');
    recommendations.push('Connection');
    recommendations.push('Commitment');
  } else if (focus.includes('career') || focus.includes('work') || focus.includes('professional')) {
    recommendations.push('Excellence');
    recommendations.push('Achievement');
    recommendations.push('Integrity');
    recommendations.push('Innovation');
    recommendations.push('Leadership');
  } else if (focus.includes('health') || focus.includes('fitness') || focus.includes('wellness')) {
    recommendations.push('Self-care');
    recommendations.push('Discipline');
    recommendations.push('Vitality');
    recommendations.push('Balance');
    recommendations.push('Mindfulness');
  } else if (focus.includes('learning') || focus.includes('growth') || focus.includes('development')) {
    recommendations.push('Growth');
    recommendations.push('Curiosity');
    recommendations.push('Wisdom');
    recommendations.push('Learning');
    recommendations.push('Progress');
  } else if (focus.includes('creative') || focus.includes('art') || focus.includes('expression')) {
    recommendations.push('Creativity');
    recommendations.push('Beauty');
    recommendations.push('Expression');
    recommendations.push('Inspiration');
    recommendations.push('Authenticity');
  } else if (relationship.includes('single')) {
    recommendations.push('Independence');
    recommendations.push('Self-discovery');
    recommendations.push('Freedom');
    recommendations.push('Adventure');
    recommendations.push('Authenticity');
  } else {
    // Default universal values
    recommendations.push('Authenticity');
    recommendations.push('Kindness');
    recommendations.push('Growth');
    recommendations.push('Peace');
    recommendations.push('Justice');
  }
  
  return recommendations.slice(0, 5);
}

function generateMoodRecommendations(responses: OnboardingData): string[] {
  const challenges = responses.challenges?.toLowerCase() || '';
  const focus = responses.currentFocus?.toLowerCase() || '';
  const focusReason = responses.focusReason?.toLowerCase() || '';
  const recommendations = [];
  
  // Based on their challenges (most specific first)
  if (challenges.includes('stress') || challenges.includes('overwhelm') || challenges.includes('pressure')) {
    recommendations.push('Overwhelmed but hopeful');
    recommendations.push('Stressed but committed');
    recommendations.push('Tired but determined');
    recommendations.push('Anxious but ready');
    recommendations.push('Busy but purposeful');
  } else if (challenges.includes('motivation') || challenges.includes('procrastination') || challenges.includes('discipline')) {
    recommendations.push('Motivated to change');
    recommendations.push('Ready for action');
    recommendations.push('Energized to start');
    recommendations.push('Determined to improve');
    recommendations.push('Focused on progress');
  } else if (challenges.includes('fear') || challenges.includes('doubt') || challenges.includes('confidence')) {
    recommendations.push('Nervous but excited');
    recommendations.push('Cautiously optimistic');
    recommendations.push('Uncertain but curious');
    recommendations.push('Vulnerable but brave');
    recommendations.push('Hesitant but hopeful');
  } else if (challenges.includes('time') || challenges.includes('balance') || challenges.includes('priorities')) {
    recommendations.push('Busy but focused');
    recommendations.push('Stretched but intentional');
    recommendations.push('Pulled in many directions');
    recommendations.push('Juggling but committed');
    recommendations.push('Time-pressed but optimistic');
  } else {
    // Based on their focus and motivation
    if (focusReason.includes('family') || focusReason.includes('love')) {
      recommendations.push('Grateful and motivated');
      recommendations.push('Loving and determined');
      recommendations.push('Protective and focused');
      recommendations.push('Caring and committed');
      recommendations.push('Devoted and hopeful');
    } else if (focusReason.includes('future') || focusReason.includes('legacy')) {
      recommendations.push('Visionary and excited');
      recommendations.push('Forward-thinking');
      recommendations.push('Ambitious and hopeful');
      recommendations.push('Future-focused');
      recommendations.push('Legacy-minded');
    } else {
      // Universal positive moods
      recommendations.push('Hopeful and ready');
      recommendations.push('Excited for change');
      recommendations.push('Peaceful but energized');
      recommendations.push('Grateful and motivated');
      recommendations.push('Inspired to grow');
    }
  }
  
  return recommendations.slice(0, 5);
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
      
      let message = `${zodiac} energy! ${zodiacTraits}`;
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
    question: "What is the one thing you are most focused on right now?",
    placeholder: "Career growth, health, relationships, learning...",
    type: 'textarea',
    showRecommendations: true,
    responseMessage: (answer, responses) => {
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
    question: "What values guide your decisions? (You can share multiple)",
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
    question: "How are you feeling right now? A quick vibe check helps me tune in. (optional)",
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
      }, 1000); // Show intro logo for 1 second
      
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
      let recs = [];
      if (step.id === 'currentFocus') {
        recs = generateFocusRecommendations(responses);
      } else if (step.id === 'focusReason') {
        recs = generateReasonRecommendations(responses);
      } else if (step.id === 'challenges') {
        recs = generateChallengesRecommendations(responses);
      } else if (step.id === 'coreValue') {
        recs = generateValuesRecommendations(responses);
      } else if (step.id === 'currentMood') {
        recs = generateMoodRecommendations(responses);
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
                                    // Add to existing answer with comma separation if needed
                                    const newValue = currentAnswer 
                                      ? currentAnswer.endsWith(', ') || currentAnswer.endsWith(',') 
                                        ? currentAnswer + rec
                                        : currentAnswer + ', ' + rec
                                      : rec;
                                    setCurrentAnswer(newValue);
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
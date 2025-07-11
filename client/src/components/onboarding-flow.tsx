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
import KnowledgeGraphBuilder from "@/components/knowledge-graph-builder";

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
  const age = responses.birthday ? new Date().getFullYear() - new Date(responses.birthday).getFullYear() : 0;
  const relationship = responses.relationship?.toLowerCase() || '';
  const recommendations = [];
  
  // Relationship context influences motivation
  const hasPartner = relationship.includes('married') || relationship.includes('relationship');
  const isSingle = relationship.includes('single');
  
  if (focus.includes('career') || focus.includes('work') || focus.includes('professional')) {
    if (hasPartner) {
      recommendations.push('Financial security for our future');
      recommendations.push('Being a provider and partner');
      recommendations.push('Setting an example of dedication');
    } else if (age >= 18 && age <= 30) {
      recommendations.push('Building financial independence');
      recommendations.push('Proving my capabilities');
      recommendations.push('Creating opportunities for myself');
    } else {
      recommendations.push('Professional fulfillment and growth');
      recommendations.push('Making a meaningful impact');
      recommendations.push('Financial security and freedom');
    }
    recommendations.push('Personal satisfaction from achievement');
    recommendations.push('Opening doors for the future');
    
  } else if (focus.includes('health') || focus.includes('fitness') || focus.includes('wellness')) {
    if (hasPartner) {
      recommendations.push('Being present and healthy for us');
      recommendations.push('Growing old together gracefully');
    } else {
      recommendations.push('Feeling confident and strong');
      recommendations.push('Having energy for adventures');
    }
    if (age >= 35) {
      recommendations.push('Aging with vitality and grace');
      recommendations.push('Preventing health issues early');
    } else {
      recommendations.push('Building lifelong healthy habits');
      recommendations.push('Looking and feeling my best');
    }
    recommendations.push('Setting a positive example');
    
  } else if (focus.includes('relationship') || focus.includes('family') || focus.includes('love')) {
    if (hasPartner) {
      recommendations.push('Deepening our bond and intimacy');
      recommendations.push('Creating a beautiful life together');
      recommendations.push('Growing through challenges as a team');
      if (age >= 25 && age <= 40) {
        recommendations.push('Building a family and legacy');
      } else {
        recommendations.push('Enjoying every moment together');
      }
    } else {
      recommendations.push('Finding my life partner');
      recommendations.push('Building meaningful connections');
      recommendations.push('Learning to love and be loved');
      recommendations.push('Creating the relationship I desire');
    }
    recommendations.push('Experiencing deep human connection');
    
  } else if (focus.includes('learning') || focus.includes('growth') || focus.includes('development')) {
    if (age >= 18 && age <= 30) {
      recommendations.push('Discovering who I really am');
      recommendations.push('Building skills for my future');
      recommendations.push('Staying curious and open-minded');
    } else if (age >= 31 && age <= 50) {
      recommendations.push('Staying relevant and adaptable');
      recommendations.push('Personal satisfaction from mastery');
      recommendations.push('Opening new career possibilities');
    } else {
      recommendations.push('Keeping my mind sharp and engaged');
      recommendations.push('Sharing wisdom with others');
      recommendations.push('Staying young at heart');
    }
    recommendations.push('Becoming the best version of myself');
    recommendations.push('The joy of continuous discovery');
    
  } else if (focus.includes('creative') || focus.includes('art') || focus.includes('expression')) {
    recommendations.push('Expressing my authentic self');
    recommendations.push('Processing emotions through creativity');
    recommendations.push('Bringing beauty into the world');
    if (hasPartner) {
      recommendations.push('Sharing my creative gifts with loved ones');
    } else {
      recommendations.push('Connecting with like-minded people');
    }
    recommendations.push('Leaving something meaningful behind');
    
  } else {
    // Default motivations based on life stage and relationship
    if (age >= 18 && age <= 25) {
      recommendations.push('Figuring out who I want to become');
      recommendations.push('Creating independence and freedom');
      recommendations.push('Building confidence in myself');
    } else if (age >= 26 && age <= 40) {
      if (hasPartner) {
        recommendations.push('Building a meaningful life together');
        recommendations.push('Creating security and stability');
      } else {
        recommendations.push('Achieving personal fulfillment');
        recommendations.push('Creating the life I envision');
      }
      recommendations.push('Making my mark on the world');
    } else {
      recommendations.push('Living authentically and purposefully');
      recommendations.push('Making a positive difference');
      recommendations.push('Finding peace and contentment');
    }
    recommendations.push('Personal happiness and well-being');
    recommendations.push('Proving to myself I can do this');
  }
  
  return recommendations.slice(0, 5);
}

function generateChallengesRecommendations(responses: OnboardingData): string[] {
  const age = responses.birthday ? new Date().getFullYear() - new Date(responses.birthday).getFullYear() : 0;
  const relationship = responses.relationship?.toLowerCase() || '';
  const focus = responses.currentFocus?.toLowerCase() || '';
  const focusReason = responses.focusReason?.toLowerCase() || '';
  
  const recommendations = [];
  const hasPartner = relationship.includes('married') || relationship.includes('relationship');
  const isSingle = relationship.includes('single');
  
  // Focus-specific challenges enhanced with full context
  if (focus.includes('career') || focus.includes('work') || focus.includes('professional')) {
    if (hasPartner) {
      recommendations.push('Balancing career ambition with relationship');
      recommendations.push('Coordinating schedules and priorities');
    } else {
      recommendations.push('Building professional network and connections');
      recommendations.push('Standing out in competitive environments');
    }
    
    if (age >= 18 && age <= 30) {
      recommendations.push('Navigating early career uncertainty');
      recommendations.push('Building confidence and credibility');
    } else if (age >= 31 && age <= 45) {
      recommendations.push('Managing increased responsibilities');
      recommendations.push('Avoiding burnout and overwhelm');
    } else {
      recommendations.push('Staying relevant in changing industries');
      recommendations.push('Managing workplace age dynamics');
    }
    recommendations.push('Imposter syndrome and self-doubt');
    
  } else if (focus.includes('health') || focus.includes('fitness') || focus.includes('wellness')) {
    if (hasPartner) {
      recommendations.push('Aligning health goals with partner');
      recommendations.push('Finding couple-friendly activities');
    } else {
      recommendations.push('Staying motivated without accountability partner');
      recommendations.push('Building healthy social connections');
    }
    
    if (age >= 18 && age <= 30) {
      recommendations.push('Breaking unhealthy habits from youth');
      recommendations.push('Social pressures around body image');
    } else if (age >= 31 && age <= 45) {
      recommendations.push('Managing slower metabolism and recovery');
      recommendations.push('Balancing family time with self-care');
    } else {
      recommendations.push('Dealing with age-related limitations');
      recommendations.push('Preventing and managing health issues');
    }
    recommendations.push('Consistency and long-term motivation');
    
  } else if (focus.includes('relationship') || focus.includes('family') || focus.includes('love')) {
    if (hasPartner) {
      recommendations.push('Maintaining intimacy and spark');
      recommendations.push('Navigating different growth rates');
      recommendations.push('Balancing individual and couple goals');
    } else {
      recommendations.push('Finding genuine connections');
      recommendations.push('Overcoming past relationship patterns');
      recommendations.push('Building confidence in dating');
    }
    
    if (age >= 18 && age <= 30) {
      recommendations.push('Learning healthy relationship skills');
    } else if (age >= 31 && age <= 45) {
      recommendations.push('Managing family and career pressures');
    } else {
      recommendations.push('Adapting to changing life phases');
    }
    recommendations.push('Communication and vulnerability');
    
  } else if (focus.includes('learning') || focus.includes('growth') || focus.includes('development')) {
    recommendations.push('Information overwhelm and choice paralysis');
    if (hasPartner) {
      recommendations.push('Finding time while maintaining relationships');
    } else {
      recommendations.push('Self-discipline without external structure');
    }
    
    if (age >= 18 && age <= 30) {
      recommendations.push('Choosing the right direction to focus on');
      recommendations.push('Financial constraints limiting options');
    } else if (age >= 31 && age <= 45) {
      recommendations.push('Learning while managing other responsibilities');
      recommendations.push('Keeping up with rapid technological change');
    } else {
      recommendations.push('Overcoming fixed mindset patterns');
      recommendations.push('Adapting to new learning methods');
    }
    recommendations.push('Applying knowledge into practical results');
    
  } else {
    // Comprehensive life-stage challenges with relationship context
    if (age >= 18 && age <= 25) {
      recommendations.push('Financial constraints and independence');
      if (isSingle) {
        recommendations.push('Building confidence and social skills');
        recommendations.push('Fear of missing out on experiences');
      } else {
        recommendations.push('Balancing relationship with personal growth');
        recommendations.push('Managing expectations from family');
      }
      recommendations.push('Decision paralysis about the future');
      recommendations.push('Comparison with peers on social media');
      
    } else if (age >= 26 && age <= 35) {
      recommendations.push('Too many competing life priorities');
      if (hasPartner) {
        recommendations.push('Coordinating major life decisions together');
        recommendations.push('Managing relationship and career growth');
      } else {
        recommendations.push('Pressure to find a life partner');
        recommendations.push('Building meaningful social connections');
      }
      recommendations.push('Rising financial responsibilities');
      recommendations.push('Feeling behind compared to others');
      
    } else if (age >= 36 && age <= 50) {
      recommendations.push('Energy levels not keeping up with demands');
      if (hasPartner) {
        recommendations.push('Maintaining relationship spark and growth');
        recommendations.push('Balancing family needs with personal goals');
      } else {
        recommendations.push('Finding love at this life stage');
        recommendations.push('Building new friendships and community');
      }
      recommendations.push('Questioning past choices and decisions');
      recommendations.push('Health concerns becoming more prominent');
      
    } else {
      recommendations.push('Adapting to changing energy and abilities');
      recommendations.push('Finding purpose and meaning in this phase');
      if (hasPartner) {
        recommendations.push('Navigating changing relationship dynamics');
      } else {
        recommendations.push('Building companionship and support');
      }
      recommendations.push('Managing health and mobility changes');
      recommendations.push('Financial planning for the future');
    }
  }
  
  return recommendations.slice(0, 5);
}

function generateValuesRecommendations(responses: OnboardingData): string[] {
  const focus = responses.currentFocus?.toLowerCase() || '';
  const relationship = responses.relationship?.toLowerCase() || '';
  const age = responses.birthday ? new Date().getFullYear() - new Date(responses.birthday).getFullYear() : 0;
  const focusReason = responses.focusReason?.toLowerCase() || '';
  const challenges = responses.challenges?.toLowerCase() || '';
  
  const recommendations = [];
  const hasPartner = relationship.includes('married') || relationship.includes('relationship');
  const isSingle = relationship.includes('single');
  
  // Values based on focus + relationship + life stage combination
  if (focus.includes('family') || relationship.includes('married') || relationship.includes('relationship')) {
    recommendations.push('Love and connection');
    if (age >= 25 && age <= 40) {
      recommendations.push('Commitment and partnership');
      recommendations.push('Security and stability');
    } else {
      recommendations.push('Devotion and loyalty');
      recommendations.push('Shared growth and adventure');
    }
    if (focusReason.includes('family') || focusReason.includes('children')) {
      recommendations.push('Legacy and future generations');
    } else {
      recommendations.push('Intimacy and trust');
    }
    recommendations.push('Harmony and peace');
    
  } else if (focus.includes('career') || focus.includes('work') || focus.includes('professional')) {
    if (age >= 18 && age <= 30) {
      recommendations.push('Ambition and drive');
      recommendations.push('Learning and growth');
      recommendations.push('Innovation and creativity');
    } else if (age >= 31 && age <= 50) {
      recommendations.push('Excellence and mastery');
      recommendations.push('Leadership and influence');
      recommendations.push('Impact and contribution');
    } else {
      recommendations.push('Wisdom and mentorship');
      recommendations.push('Legacy and meaning');
      recommendations.push('Balance and fulfillment');
    }
    
    if (focusReason.includes('family') || focusReason.includes('security')) {
      recommendations.push('Responsibility and provision');
    } else {
      recommendations.push('Achievement and recognition');
    }
    recommendations.push('Integrity and ethics');
    
  } else if (focus.includes('health') || focus.includes('fitness') || focus.includes('wellness')) {
    recommendations.push('Self-care and vitality');
    recommendations.push('Discipline and commitment');
    if (hasPartner) {
      recommendations.push('Longevity and presence');
      recommendations.push('Setting a positive example');
    } else {
      recommendations.push('Confidence and strength');
      recommendations.push('Independence and capability');
    }
    
    if (age >= 35) {
      recommendations.push('Prevention and wisdom');
    } else {
      recommendations.push('Energy and adventure');
    }
    
  } else if (focus.includes('learning') || focus.includes('growth') || focus.includes('development')) {
    recommendations.push('Curiosity and openness');
    recommendations.push('Growth and evolution');
    if (age >= 18 && age <= 30) {
      recommendations.push('Discovery and exploration');
      recommendations.push('Potential and possibility');
    } else if (age >= 31 && age <= 50) {
      recommendations.push('Mastery and expertise');
      recommendations.push('Adaptation and resilience');
    } else {
      recommendations.push('Wisdom and understanding');
      recommendations.push('Teaching and sharing');
    }
    recommendations.push('Progress and improvement');
    
  } else if (focus.includes('creative') || focus.includes('art') || focus.includes('expression')) {
    recommendations.push('Creativity and imagination');
    recommendations.push('Beauty and inspiration');
    recommendations.push('Authenticity and truth');
    if (hasPartner) {
      recommendations.push('Sharing and connection through art');
    } else {
      recommendations.push('Self-expression and identity');
    }
    recommendations.push('Passion and purpose');
    
  } else if (isSingle) {
    if (age >= 18 && age <= 30) {
      recommendations.push('Freedom and independence');
      recommendations.push('Self-discovery and exploration');
      recommendations.push('Adventure and experience');
    } else {
      recommendations.push('Authenticity and self-acceptance');
      recommendations.push('Peace and contentment');
      recommendations.push('Connection and community');
    }
    recommendations.push('Growth and empowerment');
    recommendations.push('Joy and fulfillment');
    
  } else {
    // Default values based on life stage and motivation patterns
    if (focusReason.includes('future') || focusReason.includes('legacy')) {
      recommendations.push('Purpose and meaning');
      recommendations.push('Impact and contribution');
    } else if (focusReason.includes('happiness') || focusReason.includes('fulfillment')) {
      recommendations.push('Joy and contentment');
      recommendations.push('Peace and serenity');
    } else if (challenges.includes('fear') || challenges.includes('doubt')) {
      recommendations.push('Courage and bravery');
      recommendations.push('Confidence and self-belief');
    } else {
      recommendations.push('Authenticity and truth');
      recommendations.push('Kindness and compassion');
    }
    
    recommendations.push('Growth and learning');
    recommendations.push('Balance and harmony');
    recommendations.push('Gratitude and appreciation');
  }
  
  return recommendations.slice(0, 5);
}

function generateMoodRecommendations(responses: OnboardingData): string[] {
  const challenges = responses.challenges?.toLowerCase() || '';
  const focus = responses.currentFocus?.toLowerCase() || '';
  const focusReason = responses.focusReason?.toLowerCase() || '';
  const relationship = responses.relationship?.toLowerCase() || '';
  const age = responses.birthday ? new Date().getFullYear() - new Date(responses.birthday).getFullYear() : 0;
  const coreValue = responses.coreValue?.toLowerCase() || '';
  
  const recommendations = [];
  const hasPartner = relationship.includes('married') || relationship.includes('relationship');
  const isSingle = relationship.includes('single');
  
  // Enhanced mood suggestions with emojis based on full user context
  if (challenges.includes('stress') || challenges.includes('overwhelm') || challenges.includes('pressure')) {
    if (hasPartner) {
      recommendations.push('😰 Overwhelmed but supported');
      recommendations.push('😓 Stressed but not alone');
    } else {
      recommendations.push('😤 Overwhelmed but resilient');
      recommendations.push('😣 Stressed but self-reliant');
    }
    
    if (focusReason.includes('family') || focusReason.includes('love')) {
      recommendations.push('😴 Tired but motivated by love');
    } else {
      recommendations.push('😤 Tired but purposeful');
    }
    recommendations.push('😰 Anxious but taking action');
    recommendations.push('🏃‍♀️ Busy but making progress');
    
  } else if (challenges.includes('motivation') || challenges.includes('procrastination') || challenges.includes('discipline')) {
    if (age >= 18 && age <= 30) {
      recommendations.push('💪 Ready to prove myself');
      recommendations.push('🚀 Eager to build momentum');
    } else {
      recommendations.push('🔥 Determined to break patterns');
      recommendations.push('⚡ Committed to lasting change');
    }
    
    if (coreValue.includes('growth') || coreValue.includes('learning')) {
      recommendations.push('🌱 Excited for personal evolution');
    } else {
      recommendations.push('⚡ Energized to take action');
    }
    recommendations.push('🎯 Focused on progress over perfection');
    recommendations.push('✨ Motivated by future possibilities');
    
  } else if (challenges.includes('fear') || challenges.includes('doubt') || challenges.includes('confidence')) {
    if (hasPartner) {
      recommendations.push('😅 Nervous but supported');
      recommendations.push('🤔 Uncertain but loved');
    } else {
      recommendations.push('😬 Nervous but brave');
      recommendations.push('🤷‍♀️ Uncertain but courageously moving forward');
    }
    
    if (focusReason.includes('prove') || focusReason.includes('show')) {
      recommendations.push('😟 Doubtful but determined to succeed');
    } else {
      recommendations.push('🤞 Hesitant but hopeful');
    }
    recommendations.push('💝 Vulnerable but growing stronger');
    recommendations.push('😨 Scared but taking steps anyway');
    
  } else if (challenges.includes('time') || challenges.includes('balance') || challenges.includes('priorities')) {
    if (hasPartner) {
      recommendations.push('🏃‍♀️ Busy but grateful for partnership');
      recommendations.push('🤹‍♀️ Juggling but working as a team');
    } else {
      recommendations.push('🏃‍♀️ Busy but independent');
      recommendations.push('🤸‍♀️ Stretched but capable');
    }
    
    if (age >= 30) {
      recommendations.push('⏰ Time-pressed but experienced');
    } else {
      recommendations.push('🏃‍♂️ Rushed but energetic');
    }
    recommendations.push('🎭 Pulled in directions but staying centered');
    recommendations.push('😵‍💫 Overwhelmed but prioritizing well');
    
  } else {
    // Mood based on focus, values, and life context
    if (focusReason.includes('family') || focusReason.includes('love')) {
      if (hasPartner) {
        recommendations.push('🙏 Grateful for our partnership');
        recommendations.push('❤️ Loving and deeply connected');
        recommendations.push('🛡️ Protective and nurturing');
      } else {
        recommendations.push('💕 Hopeful about finding love');
        recommendations.push('🤗 Open to deep connection');
        recommendations.push('💖 Caring and ready to share life');
      }
      recommendations.push('🙏 Devoted and purposeful');
      recommendations.push('☀️ Warm and emotionally fulfilled');
      
    } else if (focusReason.includes('future') || focusReason.includes('legacy') || focusReason.includes('impact')) {
      if (age >= 18 && age <= 30) {
        recommendations.push('🚀 Ambitious and full of potential');
        recommendations.push('🔮 Visionary about my future');
      } else if (age >= 31 && age <= 50) {
        recommendations.push('🎯 Focused on meaningful impact');
        recommendations.push('🏆 Driven by purpose and legacy');
      } else {
        recommendations.push('🧠 Wise and legacy-minded');
        recommendations.push('🤔 Reflective about contributions');
      }
      recommendations.push('💡 Forward-thinking and inspired');
      recommendations.push('✨ Excited about possibilities ahead');
      recommendations.push('🌟 Determined to make a difference');
      
    } else if (focus.includes('health') || focus.includes('fitness')) {
      recommendations.push('⚡ Energized and vitally alive');
      recommendations.push('💪 Strong and confident in my body');
      if (age >= 35) {
        recommendations.push('🙏 Grateful for my health');
        recommendations.push('🧘‍♀️ Mindful about aging gracefully');
      } else {
        recommendations.push('🔥 Powerful and physically capable');
        recommendations.push('🏃‍♀️ Excited about physical challenges');
      }
      recommendations.push('⚖️ Balanced and centered');
      
    } else {
      // Default positive moods based on relationship and age
      if (hasPartner) {
        recommendations.push('🙏 Grateful and supported');
        recommendations.push('❤️ Loved and confident');
        recommendations.push('😌 Peaceful in my relationship');
      } else if (isSingle) {
        recommendations.push('💪 Independent and self-assured');
        recommendations.push('🆓 Free and exploring possibilities');
        recommendations.push('😌 Content with my own company');
      } else {
        recommendations.push('🌈 Hopeful about the future');
        recommendations.push('😊 Optimistic and open');
        recommendations.push('🧘‍♀️ Peaceful and centered');
      }
      
      if (age >= 18 && age <= 30) {
        recommendations.push('🎉 Excited about life ahead');
      } else if (age >= 31 && age <= 50) {
        recommendations.push('💪 Confident in my capabilities');
      } else {
        recommendations.push('🧘‍♀️ Wise and at peace');
      }
      recommendations.push('🙏 Grateful for this moment');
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
  subtitle?: string;
  placeholder: string;
  type: 'input' | 'textarea' | 'select' | 'date';
  options?: string[];
  responseMessage: (answer: string, responses?: OnboardingData) => string;
  showRecommendations?: boolean;
  canSkip?: boolean;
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
    canSkip: true,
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
    question: "How are you feeling right now? A quick vibe check helps me tune in.",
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
  const [showKnowledgeBuilder, setShowKnowledgeBuilder] = useState(false);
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
            
            // Show knowledge graph builder instead of immediate completion
            setShowKnowledgeBuilder(true);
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

  // Show knowledge graph builder if triggered
  if (showKnowledgeBuilder) {
    return (
      <KnowledgeGraphBuilder 
        userData={responses}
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

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl">
          {introComplete ? (
            /* Fixed height container to prevent shifting */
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
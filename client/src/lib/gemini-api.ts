import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize the Gemini API client
const genAI = new GoogleGenerativeAI(
  import.meta.env.VITE_GOOGLE_AI_API_KEY || 
  import.meta.env.VITE_GEMINI_API_KEY || 
  ""
);

export interface SentimentAnalysis {
  sentiment_score: number; // 1-10 scale
  sentiment_label: "positive" | "negative" | "neutral";
  emotions: string[];
}

export interface ReflectionResponse {
  reflection: string;
}

export interface RecommendationResponse {
  id: number;
  title: string;
  description: string;
  icon: string;
  action: string;
}

export class GeminiAPI {
  private model;

  constructor() {
    this.model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  }

  async analyzeSentiment(text: string): Promise<SentimentAnalysis> {
    try {
      const prompt = `Analyze the sentiment and emotions in this journal entry. Return a JSON response with:
      - sentiment_score: number between 1-10 (1=very negative, 5=neutral, 10=very positive)
      - sentiment_label: "positive", "negative", or "neutral"
      - emotions: array of 1-3 primary emotions detected (e.g., ["grateful", "excited", "anxious"])
      
      Journal entry: "${text}"
      
      Respond only with valid JSON.`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text_response = response.text();
      
      return JSON.parse(text_response);
    } catch (error) {
      console.error("Error analyzing sentiment:", error);
      // Return default neutral analysis
      return {
        sentiment_score: 5,
        sentiment_label: "neutral",
        emotions: ["neutral"]
      };
    }
  }

  async generateReflection(text: string): Promise<string> {
    try {
      const prompt = `As an empathetic AI journal coach, provide a thoughtful reflection on this journal entry. Be supportive, insightful, and encourage self-reflection. Ask a follow-up question to continue the conversation. Keep it conversational and under 150 words.

      Journal entry: "${text}"`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error("Error generating reflection:", error);
      return "Thank you for sharing your thoughts. Journaling is a powerful tool for self-reflection and growth. How are you feeling about what you've written?";
    }
  }

  async generateChatResponse(message: string, conversationHistory?: string): Promise<string> {
    try {
      const prompt = `You are an empathetic AI journal coach. Continue this conversation naturally, being supportive and insightful. Ask thoughtful follow-up questions and provide gentle guidance. Keep responses under 100 words.

      ${conversationHistory ? `Conversation history:\n${conversationHistory}` : ''}
      User: ${message}`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error("Error generating chat response:", error);
      return "I understand. Thank you for sharing that with me. How does that make you feel?";
    }
  }

  async generateRecommendations(
    averageSentiment: number,
    topEmotions: string[],
    entryCount: number
  ): Promise<RecommendationResponse[]> {
    try {
      const prompt = `Based on this user's recent journal entries and emotional patterns, suggest 2-3 personalized wellness recommendations. Return a JSON array of recommendations, each with:
      - title: short recommendation title
      - description: brief explanation (under 50 words)
      - icon: FontAwesome icon class (e.g., "fas fa-leaf")
      - action: call-to-action text

      Recent entries sentiment: ${averageSentiment}/10
      Top emotions: ${topEmotions.join(', ')}
      Entry count: ${entryCount}

      Respond only with valid JSON array.`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text_response = response.text();
      
      return JSON.parse(text_response);
    } catch (error) {
      console.error("Error generating recommendations:", error);
      // Return fallback recommendations
      return [
        {
          id: 1,
          title: "Continue Journaling",
          description: "Keep up your great journaling habit for better self-awareness",
          icon: "fas fa-edit",
          action: "Write Entry"
        },
        {
          id: 2,
          title: "Mindful Breathing",
          description: "Take 5 minutes for deep breathing to center yourself",
          icon: "fas fa-leaf",
          action: "Try Now"
        }
      ];
    }
  }
}

// Export a singleton instance
export const geminiAPI = new GeminiAPI();

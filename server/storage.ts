import { 
  users, 
  journalEntries, 
  aiReflections, 
  chatMessages, 
  dailyPrompts,
  type User, 
  type InsertUser,
  type JournalEntry,
  type InsertJournalEntry,
  type AIReflection,
  type ChatMessage,
  type InsertChatMessage,
  type DailyPrompt
} from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createJournalEntry(entry: InsertJournalEntry & { sentimentScore?: number; sentimentLabel?: string; emotions?: string[] }): Promise<JournalEntry>;
  getJournalEntries(userId: number, limit?: number): Promise<JournalEntry[]>;
  getJournalEntry(id: number): Promise<JournalEntry | undefined>;
  updateJournalEntry(id: number, updates: Partial<JournalEntry>): Promise<JournalEntry | undefined>;
  
  createAIReflection(entryId: number, reflection: string): Promise<AIReflection>;
  getAIReflection(entryId: number): Promise<AIReflection | undefined>;
  
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getChatMessages(entryId?: number): Promise<ChatMessage[]>;
  
  getDailyPrompt(): Promise<DailyPrompt | undefined>;
  getUserStats(userId: number, days?: number): Promise<{
    totalEntries: number;
    averageSentiment: number;
    emotionBreakdown: Record<string, number>;
    sentimentTrend: number[];
  }>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private journalEntries: Map<number, JournalEntry>;
  private aiReflections: Map<number, AIReflection>;
  private chatMessages: Map<number, ChatMessage>;
  private dailyPrompts: Map<number, DailyPrompt>;
  private currentUserId: number;
  private currentEntryId: number;
  private currentReflectionId: number;
  private currentMessageId: number;
  private currentPromptId: number;

  constructor() {
    this.users = new Map();
    this.journalEntries = new Map();
    this.aiReflections = new Map();
    this.chatMessages = new Map();
    this.dailyPrompts = new Map();
    this.currentUserId = 1;
    this.currentEntryId = 1;
    this.currentReflectionId = 1;
    this.currentMessageId = 1;
    this.currentPromptId = 1;
    
    // Initialize with sample prompts
    this.initializePrompts();
  }

  private initializePrompts() {
    const prompts = [
      "What's one small thing that brought you joy today, and how can you create more moments like this?",
      "Describe a challenge you faced today and what it taught you about yourself.",
      "What are you most grateful for right now, and why does it matter to you?",
      "How did you show kindness to yourself or others today?",
      "What emotion did you feel most strongly today, and what triggered it?",
      "What's something you learned about yourself this week?",
      "If you could give your past self one piece of advice, what would it be?",
    ];

    prompts.forEach(prompt => {
      const dailyPrompt: DailyPrompt = {
        id: this.currentPromptId++,
        prompt,
        category: "reflection",
        isActive: true,
      };
      this.dailyPrompts.set(dailyPrompt.id, dailyPrompt);
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createJournalEntry(entry: InsertJournalEntry & { sentimentScore?: number; sentimentLabel?: string; emotions?: string[] }): Promise<JournalEntry> {
    const id = this.currentEntryId++;
    const journalEntry: JournalEntry = {
      id,
      userId: entry.userId,
      content: entry.content,
      transcription: entry.transcription || null,
      sentimentScore: entry.sentimentScore || null,
      sentimentLabel: entry.sentimentLabel || null,
      emotions: entry.emotions || null,
      timestamp: new Date(),
    };
    this.journalEntries.set(id, journalEntry);
    return journalEntry;
  }

  async getJournalEntries(userId: number, limit = 10): Promise<JournalEntry[]> {
    return Array.from(this.journalEntries.values())
      .filter(entry => entry.userId === userId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  async getJournalEntry(id: number): Promise<JournalEntry | undefined> {
    return this.journalEntries.get(id);
  }

  async updateJournalEntry(id: number, updates: Partial<JournalEntry>): Promise<JournalEntry | undefined> {
    const entry = this.journalEntries.get(id);
    if (!entry) return undefined;
    
    const updatedEntry = { ...entry, ...updates };
    this.journalEntries.set(id, updatedEntry);
    return updatedEntry;
  }

  async createAIReflection(entryId: number, reflection: string): Promise<AIReflection> {
    const id = this.currentReflectionId++;
    const aiReflection: AIReflection = {
      id,
      entryId,
      reflection,
      timestamp: new Date(),
    };
    this.aiReflections.set(id, aiReflection);
    return aiReflection;
  }

  async getAIReflection(entryId: number): Promise<AIReflection | undefined> {
    return Array.from(this.aiReflections.values()).find(r => r.entryId === entryId);
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const id = this.currentMessageId++;
    const chatMessage: ChatMessage = {
      id,
      entryId: message.entryId || null,
      isUser: message.isUser,
      message: message.message,
      timestamp: new Date(),
    };
    this.chatMessages.set(id, chatMessage);
    return chatMessage;
  }

  async getChatMessages(entryId?: number): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(msg => entryId ? msg.entryId === entryId : true)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  async getDailyPrompt(): Promise<DailyPrompt | undefined> {
    const prompts = Array.from(this.dailyPrompts.values()).filter(p => p.isActive);
    if (prompts.length === 0) return undefined;
    
    const today = new Date().getDate();
    return prompts[today % prompts.length];
  }

  async getUserStats(userId: number, days = 7): Promise<{
    totalEntries: number;
    averageSentiment: number;
    emotionBreakdown: Record<string, number>;
    sentimentTrend: number[];
  }> {
    const entries = Array.from(this.journalEntries.values())
      .filter(entry => entry.userId === userId)
      .filter(entry => {
        const entryDate = new Date(entry.timestamp);
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        return entryDate >= cutoffDate;
      });

    const totalEntries = entries.length;
    
    const sentimentScores = entries
      .map(e => e.sentimentScore)
      .filter((score): score is number => score !== null);
    
    const averageSentiment = sentimentScores.length > 0 
      ? sentimentScores.reduce((sum, score) => sum + score, 0) / sentimentScores.length 
      : 0;

    const emotionBreakdown: Record<string, number> = {};
    entries.forEach(entry => {
      if (entry.emotions) {
        entry.emotions.forEach(emotion => {
          emotionBreakdown[emotion] = (emotionBreakdown[emotion] || 0) + 1;
        });
      }
    });

    // Generate sentiment trend for the last 7 days
    const sentimentTrend: number[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayEntries = entries.filter(entry => {
        const entryDate = new Date(entry.timestamp);
        return entryDate.toDateString() === date.toDateString();
      });
      
      const dayScores = dayEntries
        .map(e => e.sentimentScore)
        .filter((score): score is number => score !== null);
      
      const dayAverage = dayScores.length > 0 
        ? dayScores.reduce((sum, score) => sum + score, 0) / dayScores.length 
        : 5; // neutral baseline
        
      sentimentTrend.push(dayAverage);
    }

    return {
      totalEntries,
      averageSentiment,
      emotionBreakdown,
      sentimentTrend,
    };
  }
}

export const storage = new MemStorage();

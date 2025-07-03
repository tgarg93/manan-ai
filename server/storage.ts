import { 
  users, 
  journalEntries, 
  aiReflections, 
  chatMessages, 
  dailyPrompts,
  knowledgeNodes,
  knowledgeRelationships,
  knowledgeExtractions,
  userSessions,
  type User, 
  type InsertUser,
  type JournalEntry,
  type InsertJournalEntry,
  type AIReflection,
  type ChatMessage,
  type InsertChatMessage,
  type DailyPrompt,
  type KnowledgeNode,
  type InsertKnowledgeNode,
  type KnowledgeRelationship,
  type InsertKnowledgeRelationship,
  type KnowledgeExtraction,
  type InsertKnowledgeExtraction,
  type UserSession
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, lt } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<User>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;

  // Session management
  createUserSession(session: { userId: number; sessionToken: string; expiresAt: Date }): Promise<UserSession>;
  getUserSession(sessionToken: string): Promise<UserSession | undefined>;
  deleteUserSession(sessionToken: string): Promise<void>;
  cleanupExpiredSessions(): Promise<void>;

  // Data migration
  migrateDemoDataToUser(newUserId: number, demoUserId: number): Promise<void>;
  getDemoUserData(): Promise<{ entryCount: number; knowledgeNodeCount: number; relationshipCount: number; }>;
  
  createJournalEntry(entry: InsertJournalEntry & { title?: string; sentimentScore?: number; sentimentLabel?: string; emotions?: string[] }): Promise<JournalEntry>;
  getJournalEntries(userId: number, limit?: number): Promise<JournalEntry[]>;
  getJournalEntry(id: number): Promise<JournalEntry | undefined>;
  updateJournalEntry(id: number, updates: Partial<JournalEntry>): Promise<JournalEntry | undefined>;
  deleteJournalEntry(id: number): Promise<JournalEntry | undefined>;
  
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

  // Knowledge Graph operations
  createKnowledgeNode(node: InsertKnowledgeNode): Promise<KnowledgeNode>;
  getKnowledgeNodes(userId: number, type?: string): Promise<KnowledgeNode[]>;
  getKnowledgeNode(id: number): Promise<KnowledgeNode | undefined>;
  updateKnowledgeNode(id: number, updates: Partial<KnowledgeNode>): Promise<KnowledgeNode | undefined>;
  findOrCreateKnowledgeNode(userId: number, type: string, label: string): Promise<KnowledgeNode>;
  
  createKnowledgeRelationship(relationship: InsertKnowledgeRelationship): Promise<KnowledgeRelationship>;
  getKnowledgeRelationships(userId: number, nodeId?: number): Promise<KnowledgeRelationship[]>;
  updateKnowledgeRelationship(id: number, updates: Partial<KnowledgeRelationship>): Promise<KnowledgeRelationship | undefined>;
  
  createKnowledgeExtraction(extraction: InsertKnowledgeExtraction): Promise<KnowledgeExtraction>;
  getKnowledgeExtractions(entryId: number): Promise<KnowledgeExtraction[]>;
  getAllKnowledgeExtractions(userId: number): Promise<KnowledgeExtraction[]>;

  getKnowledgeGraph(userId: number): Promise<{
    nodes: KnowledgeNode[];
    relationships: KnowledgeRelationship[];
  }>;

  cleanupKnowledgeForDeletedEntry(entryId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  private initialized = false;

  constructor() {
    // Initialize prompts lazily on first use
  }

  private async ensureInitialized() {
    if (!this.initialized) {
      await this.initializePrompts();
      this.initialized = true;
    }
  }

  private async initializePrompts() {
    try {
      const existingPrompts = await db.select().from(dailyPrompts).limit(1);
      
      if (existingPrompts.length === 0) {
        const prompts = [
          "What's one small thing that brought you joy today, and how can you create more moments like this?",
          "Describe a challenge you faced today and what it taught you about yourself.",
          "What are you most grateful for right now, and why does it matter to you?",
          "How did you show kindness to yourself or others today?",
          "What emotion did you feel most strongly today, and what triggered it?",
          "What's something you learned about yourself this week?",
          "If you could give your past self one piece of advice, what would it be?",
        ];

        for (const prompt of prompts) {
          await db
            .insert(dailyPrompts)
            .values({
              prompt,
              category: "reflection",
              isActive: true,
            });
        }
      }
    } catch (error) {
      console.error("Error initializing prompts:", error);
    }
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    const allUsers = await db
      .select()
      .from(users);
    return allUsers;
  }

  // Session management methods
  async createUserSession(session: { userId: number; sessionToken: string; expiresAt: Date }): Promise<UserSession> {
    const [newSession] = await db
      .insert(userSessions)
      .values(session)
      .returning();
    return newSession;
  }

  async getUserSession(sessionToken: string): Promise<UserSession | undefined> {
    const [session] = await db
      .select()
      .from(userSessions)
      .where(eq(userSessions.sessionToken, sessionToken));
    return session || undefined;
  }

  async deleteUserSession(sessionToken: string): Promise<void> {
    await db
      .delete(userSessions)
      .where(eq(userSessions.sessionToken, sessionToken));
  }

  async cleanupExpiredSessions(): Promise<void> {
    await db
      .delete(userSessions)
      .where(lt(userSessions.expiresAt, new Date()));
  }

  // Data migration methods
  async migrateDemoDataToUser(newUserId: number, demoUserId: number): Promise<void> {
    // Migrate journal entries
    await db
      .update(journalEntries)
      .set({ userId: newUserId })
      .where(eq(journalEntries.userId, demoUserId));

    // Migrate knowledge nodes
    await db
      .update(knowledgeNodes)
      .set({ userId: newUserId })
      .where(eq(knowledgeNodes.userId, demoUserId));

    // Migrate knowledge relationships
    await db
      .update(knowledgeRelationships)
      .set({ userId: newUserId })
      .where(eq(knowledgeRelationships.userId, demoUserId));

    // Migrate knowledge extractions
    await db
      .update(knowledgeExtractions)
      .set({ userId: newUserId })
      .where(eq(knowledgeExtractions.userId, demoUserId));
  }

  async getDemoUserData(): Promise<{
    entryCount: number;
    knowledgeNodeCount: number;
    relationshipCount: number;
  }> {
    const demoUser = await this.getUserByUsername("demo");
    if (!demoUser) {
      return { entryCount: 0, knowledgeNodeCount: 0, relationshipCount: 0 };
    }

    const [entries, nodes, relationships] = await Promise.all([
      db.select().from(journalEntries).where(eq(journalEntries.userId, demoUser.id)),
      db.select().from(knowledgeNodes).where(eq(knowledgeNodes.userId, demoUser.id)),
      db.select().from(knowledgeRelationships).where(eq(knowledgeRelationships.userId, demoUser.id)),
    ]);

    return {
      entryCount: entries.length,
      knowledgeNodeCount: nodes.length,
      relationshipCount: relationships.length,
    };
  }

  async createJournalEntry(entry: InsertJournalEntry & { title?: string; sentimentScore?: number; sentimentLabel?: string; emotions?: string[]; audioData?: string; audioMimeType?: string; audioDuration?: number; timestamp?: Date }): Promise<JournalEntry> {
    const values = {
      userId: entry.userId,
      title: entry.title,
      content: entry.content,
      transcription: entry.transcription,
      sentimentScore: entry.sentimentScore,
      sentimentLabel: entry.sentimentLabel,
      emotions: entry.emotions,
      audioData: entry.audioData,
      audioMimeType: entry.audioMimeType,
      audioDuration: entry.audioDuration,
      ...(entry.timestamp && { timestamp: entry.timestamp }),
    };
    
    const [journalEntry] = await db
      .insert(journalEntries)
      .values(values)
      .returning();
    return journalEntry;
  }

  async getJournalEntries(userId: number, limit = 10): Promise<JournalEntry[]> {
    const entries = await db
      .select()
      .from(journalEntries)
      .where(eq(journalEntries.userId, userId))
      .orderBy(desc(journalEntries.timestamp))
      .limit(limit);
    
    return entries; // Already ordered newest first
  }

  async getJournalEntry(id: number): Promise<JournalEntry | undefined> {
    const [entry] = await db.select().from(journalEntries).where(eq(journalEntries.id, id));
    return entry || undefined;
  }

  async updateJournalEntry(id: number, updates: Partial<JournalEntry>): Promise<JournalEntry | undefined> {
    const [updatedEntry] = await db
      .update(journalEntries)
      .set(updates)
      .where(eq(journalEntries.id, id))
      .returning();
    return updatedEntry || undefined;
  }

  async deleteJournalEntry(id: number): Promise<JournalEntry | undefined> {
    const [deletedEntry] = await db
      .delete(journalEntries)
      .where(eq(journalEntries.id, id))
      .returning();
    return deletedEntry || undefined;
  }

  async createAIReflection(entryId: number, reflection: string): Promise<AIReflection> {
    const [aiReflection] = await db
      .insert(aiReflections)
      .values({
        entryId,
        reflection,
      })
      .returning();
    return aiReflection;
  }

  async getAIReflection(entryId: number): Promise<AIReflection | undefined> {
    const [reflection] = await db
      .select()
      .from(aiReflections)
      .where(eq(aiReflections.entryId, entryId));
    return reflection || undefined;
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [chatMessage] = await db
      .insert(chatMessages)
      .values(message)
      .returning();
    return chatMessage;
  }

  async getChatMessages(entryId?: number): Promise<ChatMessage[]> {
    if (entryId) {
      const messages = await db
        .select()
        .from(chatMessages)
        .where(eq(chatMessages.entryId, entryId))
        .orderBy(chatMessages.timestamp);
      return messages;
    }
    
    const messages = await db
      .select()
      .from(chatMessages)
      .orderBy(chatMessages.timestamp);
    return messages;
  }

  async getDailyPrompt(): Promise<DailyPrompt | undefined> {
    await this.ensureInitialized();
    
    const prompts = await db
      .select()
      .from(dailyPrompts)
      .where(eq(dailyPrompts.isActive, true));
    
    if (prompts.length === 0) return undefined;
    
    const today = new Date().getDate();
    return prompts[today % prompts.length];
  }

  async getUserStats(userId: number, days?: number): Promise<{
    totalEntries: number;
    averageSentiment: number;
    emotionBreakdown: Record<string, number>;
    sentimentTrend: number[];
  }> {
    const entries = await db
      .select()
      .from(journalEntries)
      .where(eq(journalEntries.userId, userId));

    // Filter entries by date if days is specified
    let recentEntries = entries;
    if (days !== undefined) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      recentEntries = entries.filter(entry => new Date(entry.timestamp) >= cutoffDate);
    }
    
    const totalEntries = recentEntries.length;
    
    const sentimentScores = recentEntries
      .map(e => e.sentimentScore)
      .filter((score): score is number => score !== null);
    
    const averageSentiment = sentimentScores.length > 0 
      ? sentimentScores.reduce((sum, score) => sum + score, 0) / sentimentScores.length 
      : 0;

    const emotionBreakdown: Record<string, number> = {};
    recentEntries.forEach(entry => {
      if (entry.emotions) {
        entry.emotions.forEach(emotion => {
          emotionBreakdown[emotion] = (emotionBreakdown[emotion] || 0) + 1;
        });
      }
    });

    // Generate sentiment trend 
    const sentimentTrend: number[] = [];
    
    if (days !== undefined) {
      // Generate daily trend for specified period
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dayEntries = recentEntries.filter(entry => {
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
    } else {
      // For "all time", generate trend based on chronological order of entries
      // Group entries by week to create a manageable trend
      const sortedEntries = recentEntries
        .filter(entry => entry.sentimentScore !== null)
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      
      if (sortedEntries.length > 0) {
        const weeksCount = Math.min(12, Math.ceil(sortedEntries.length / 7)); // Max 12 weeks
        const entriesPerWeek = Math.ceil(sortedEntries.length / weeksCount);
        
        for (let i = 0; i < weeksCount; i++) {
          const weekEntries = sortedEntries.slice(i * entriesPerWeek, (i + 1) * entriesPerWeek);
          const weekScores = weekEntries
            .map(e => e.sentimentScore)
            .filter((score): score is number => score !== null);
          
          const weekAverage = weekScores.length > 0 
            ? weekScores.reduce((sum, score) => sum + score, 0) / weekScores.length 
            : 5;
            
          sentimentTrend.push(weekAverage);
        }
      }
    }

    return {
      totalEntries,
      averageSentiment,
      emotionBreakdown,
      sentimentTrend,
    };
  }

  // Knowledge Graph operations
  async createKnowledgeNode(node: InsertKnowledgeNode): Promise<KnowledgeNode> {
    const [newNode] = await db
      .insert(knowledgeNodes)
      .values({
        ...node,
        updatedAt: new Date()
      })
      .returning();
    return newNode;
  }

  async getKnowledgeNodes(userId: number, type?: string): Promise<KnowledgeNode[]> {
    if (type) {
      const nodes = await db
        .select()
        .from(knowledgeNodes)
        .where(and(
          eq(knowledgeNodes.userId, userId),
          eq(knowledgeNodes.type, type)
        ))
        .orderBy(knowledgeNodes.createdAt);
      return nodes;
    } else {
      const nodes = await db
        .select()
        .from(knowledgeNodes)
        .where(eq(knowledgeNodes.userId, userId))
        .orderBy(knowledgeNodes.createdAt);
      return nodes;
    }
  }

  async getKnowledgeNode(id: number): Promise<KnowledgeNode | undefined> {
    const [node] = await db
      .select()
      .from(knowledgeNodes)
      .where(eq(knowledgeNodes.id, id));
    return node;
  }

  async updateKnowledgeNode(id: number, updates: Partial<KnowledgeNode>): Promise<KnowledgeNode | undefined> {
    const [updatedNode] = await db
      .update(knowledgeNodes)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(knowledgeNodes.id, id))
      .returning();
    return updatedNode;
  }

  async findOrCreateKnowledgeNode(userId: number, type: string, label: string): Promise<KnowledgeNode> {
    // First try to find existing node
    const [existingNode] = await db
      .select()
      .from(knowledgeNodes)
      .where(and(
        eq(knowledgeNodes.userId, userId),
        eq(knowledgeNodes.type, type),
        eq(knowledgeNodes.label, label)
      ));

    if (existingNode) {
      return existingNode;
    }

    // Create new node if not found
    return this.createKnowledgeNode({
      userId,
      type,
      label,
      confidence: 0.8,
      isExplicit: false
    });
  }

  async createKnowledgeRelationship(relationship: InsertKnowledgeRelationship): Promise<KnowledgeRelationship> {
    const [newRelationship] = await db
      .insert(knowledgeRelationships)
      .values({
        ...relationship,
        updatedAt: new Date()
      })
      .returning();
    return newRelationship;
  }

  async getKnowledgeRelationships(userId: number, nodeId?: number): Promise<KnowledgeRelationship[]> {
    // Simplified version - get all relationships for user first
    const relationships = await db
      .select()
      .from(knowledgeRelationships)
      .where(eq(knowledgeRelationships.userId, userId))
      .orderBy(knowledgeRelationships.createdAt);
    
    if (nodeId) {
      // Filter in memory for specific node
      return relationships.filter(rel => 
        rel.fromNodeId === nodeId || rel.toNodeId === nodeId
      );
    }
    
    return relationships;
  }

  async updateKnowledgeRelationship(id: number, updates: Partial<KnowledgeRelationship>): Promise<KnowledgeRelationship | undefined> {
    const [updatedRelationship] = await db
      .update(knowledgeRelationships)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(knowledgeRelationships.id, id))
      .returning();
    return updatedRelationship;
  }

  async createKnowledgeExtraction(extraction: InsertKnowledgeExtraction): Promise<KnowledgeExtraction> {
    const [newExtraction] = await db
      .insert(knowledgeExtractions)
      .values(extraction)
      .returning();
    return newExtraction;
  }

  async getKnowledgeExtractions(entryId: number): Promise<KnowledgeExtraction[]> {
    const extractions = await db
      .select()
      .from(knowledgeExtractions)
      .where(eq(knowledgeExtractions.entryId, entryId))
      .orderBy(knowledgeExtractions.createdAt);
    return extractions;
  }

  async getAllKnowledgeExtractions(userId: number): Promise<KnowledgeExtraction[]> {
    const extractions = await db
      .select()
      .from(knowledgeExtractions)
      .where(eq(knowledgeExtractions.userId, userId))
      .orderBy(knowledgeExtractions.createdAt);
    return extractions;
  }

  async getKnowledgeGraph(userId: number): Promise<{
    nodes: KnowledgeNode[];
    relationships: KnowledgeRelationship[];
  }> {
    // Run both queries in parallel for better performance
    const [nodes, relationships] = await Promise.all([
      this.getKnowledgeNodes(userId),
      this.getKnowledgeRelationships(userId)
    ]);
    
    return { nodes, relationships };
  }

  async cleanupKnowledgeForDeletedEntry(entryId: number): Promise<void> {
    await this.ensureInitialized();
    
    try {
      // Delete knowledge extractions for this entry
      await db.delete(knowledgeExtractions)
        .where(eq(knowledgeExtractions.entryId, entryId));

      // Find nodes that were only from this entry (sourceEntryId matches)
      const nodesToDelete = await db.select()
        .from(knowledgeNodes)
        .where(eq(knowledgeNodes.sourceEntryId, entryId));

      // Delete relationships involving these nodes
      for (const node of nodesToDelete) {
        await db.delete(knowledgeRelationships)
          .where(
            or(
              eq(knowledgeRelationships.fromNodeId, node.id),
              eq(knowledgeRelationships.toNodeId, node.id)
            )
          );
      }

      // Delete the nodes themselves
      if (nodesToDelete.length > 0) {
        await db.delete(knowledgeNodes)
          .where(eq(knowledgeNodes.sourceEntryId, entryId));
      }

      console.log(`Cleaned up knowledge data for deleted entry ${entryId}: ${nodesToDelete.length} nodes and their relationships`);
    } catch (error) {
      console.error(`Error cleaning up knowledge for entry ${entryId}:`, error);
      throw error;
    }
  }
}

export const storage = new DatabaseStorage();

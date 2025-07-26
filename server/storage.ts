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
  notesEntries,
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
  type UserSession,
  type NotesEntry,
  type InsertNotesEntry
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, lt } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<User>): Promise<User | undefined>;
  deleteUser(id: number): Promise<void>;
  getAllUsers(): Promise<User[]>;

  // Session management
  createUserSession(session: { userId: number; sessionToken: string; expiresAt: Date }): Promise<UserSession>;
  getUserSession(sessionToken: string): Promise<UserSession | undefined>;
  deleteUserSession(sessionToken: string): Promise<void>;
  cleanupExpiredSessions(): Promise<void>;


  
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
  deleteKnowledgeNode(id: number): Promise<void>;
  deleteKnowledgeRelationship(id: number): Promise<void>;
  clearKnowledgeExtractions(userId: number): Promise<void>;
  updateKnowledgeRelationship(id: number, updates: Partial<KnowledgeRelationship>): Promise<KnowledgeRelationship | undefined>;
  
  createKnowledgeExtraction(extraction: InsertKnowledgeExtraction): Promise<KnowledgeExtraction>;
  getKnowledgeExtractions(entryId: number): Promise<KnowledgeExtraction[]>;
  getAllKnowledgeExtractions(userId: number): Promise<KnowledgeExtraction[]>;

  getKnowledgeGraph(userId: number): Promise<{
    nodes: KnowledgeNode[];
    relationships: KnowledgeRelationship[];
  }>;

  cleanupKnowledgeForDeletedEntry(entryId: number): Promise<void>;

  // Notes operations
  createNotesEntry(entry: InsertNotesEntry): Promise<NotesEntry>;
  getNotesEntries(userId: number, limit?: number): Promise<NotesEntry[]>;
  getNotesEntry(id: number): Promise<NotesEntry | undefined>;
  updateNotesEntry(id: number, updates: Partial<NotesEntry>): Promise<NotesEntry | undefined>;
  deleteNotesEntry(id: number): Promise<NotesEntry | undefined>;
}

export class DatabaseStorage implements IStorage {
  private initialized = false;

  constructor() {
    // Initialize prompts lazily on first use
  }

  private async ensureInitialized() {
    if (!this.initialized) {
      await this.initializePrompts();
      await this.initializeDemoAccount();
      this.initialized = true;
    }
  }

  private async initializeDemoAccount() {
    try {
      // Check if demo account already exists
      const existingDemo = await this.getUserByEmail("demo@mananai.com");
      if (existingDemo) {
        // Check if demo user needs AI knowledge extraction
        const extractions = await this.getAllKnowledgeExtractions(existingDemo.id);
        const entries = await this.getJournalEntries(existingDemo.id, 10);
        
        if (extractions.length === 0 && entries.length > 0) {
          console.log("Demo user exists but needs AI knowledge extraction - performing one-time sync...");
          await this.performDemoKnowledgeSync(existingDemo.id);
        }
        return; // Demo account already exists
      }

      // Create demo account using direct database insertion since createUser expects plain password
      const [demoUser] = await db.insert(users).values({
        username: "demo@mananai.com",
        email: "demo@mananai.com", 
        password: "$2b$12$Uj6N6EFI136yPO0DwEOgpes/NzPt8TVsINevaG9sWA1oc8dtGjZCm", // demo123 hashed
        name: "Demo User",
        profilePicture: null,
        dateOfBirth: "1990-01-01",
        sex: "prefer-not-to-say",
        relationship: "single",
        location: "San Francisco, CA"
      }).returning();

      // Generate synthetic journal entries
      const syntheticEntries = [
        {
          content: "Had a wonderful morning walk through Golden Gate Park today. The fog was rolling in and there was something so peaceful about watching the city wake up. I've been thinking a lot about work-life balance lately - maybe I need to prioritize these quiet moments more often. Started reading 'The Power of Now' and it's really resonating with me. The idea that happiness exists in the present moment feels revolutionary yet so simple.",
          title: "Morning reflections on balance",
          sentimentScore: 0.7,
          sentimentLabel: "positive",
          emotions: ["peaceful", "contemplative", "hopeful"],
          createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
        },
        {
          content: "Rough day at work. The project deadline is approaching and I feel like I'm drowning in tasks. Had a difficult conversation with my manager about expectations. I know I'm capable of great work, but lately I've been doubting myself. Need to remember that setbacks are part of growth. Called my sister tonight - her perspective always helps me see things differently. Maybe I should consider talking to a therapist about managing work stress.",
          title: "Processing work challenges",
          sentimentScore: -0.3,
          sentimentLabel: "mixed",
          emotions: ["stressed", "overwhelmed", "reflective"],
          createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // 5 days ago
        },
        {
          content: "Tried a new yoga class today and surprisingly loved it! The instructor talked about letting go of perfectionism, which hit me right in the feels. I've always been hard on myself about not being 'good enough' at things immediately. During savasana, I actually felt my shoulders relax for the first time in months. Thinking about signing up for the monthly package. Small steps toward taking better care of myself.",
          title: "Discovering yoga and self-compassion",
          sentimentScore: 0.8,
          sentimentLabel: "positive",
          emotions: ["surprised", "grateful", "self-compassionate"],
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) // 3 days ago
        },
        {
          content: "Spent the afternoon helping my neighbor with their garden. There's something therapeutic about working with soil and plants. We talked about her late husband and how gardening keeps his memory alive. It made me think about legacy and what I want to leave behind. Not just career achievements, but the relationships I build and the kindness I share. Simple moments like this remind me what really matters.",
          title: "Gardening and legacy thoughts",
          sentimentScore: 0.6,
          sentimentLabel: "positive",
          emotions: ["thoughtful", "connected", "purposeful"],
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
        },
        {
          content: "Woke up feeling anxious about nothing specific - just that general sense of unease. Decided to try the breathing technique I learned in yoga class. 4 counts in, hold for 4, out for 6. After ten minutes, the anxiety lifted enough for me to function. Had coffee and journaled about what might be triggering this. I think it's the uncertainty about my career direction. Need to make some decisions soon, but for now, I'm proud of myself for using healthy coping strategies.",
          title: "Managing morning anxiety",
          sentimentScore: 0.1,
          sentimentLabel: "mixed",
          emotions: ["anxious", "proud", "uncertain"],
          createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 day ago
        },
        {
          content: "Beautiful Sunday brunch with friends I haven't seen in months. We laughed until our stomachs hurt talking about old college stories. Sarah mentioned she's been going to therapy and how much it's helped her. I admire her courage to prioritize mental health. The conversation got deep - we talked about our dreams, fears, and how we've all changed since our twenties. Grateful for friendships that can handle both silly and serious. These connections feed my soul.",
          title: "Soul-feeding friendships",
          sentimentScore: 0.9,
          sentimentLabel: "positive",
          emotions: ["joyful", "grateful", "connected"],
          createdAt: new Date() // Today
        }
      ];

      // Create journal entries for demo user
      for (const entry of syntheticEntries) {
        await this.createJournalEntry({
          userId: demoUser.id,
          content: entry.content,
          title: entry.title,
          sentimentScore: entry.sentimentScore,
          sentimentLabel: entry.sentimentLabel,
          emotions: entry.emotions,
          timestamp: entry.createdAt
        });
      }

      // Create synthetic knowledge graph data for demo entries
      await this.createSyntheticKnowledgeGraph(demoUser.id);

      console.log("Demo account initialized with synthetic journal entries and knowledge graph");
    } catch (error) {
      console.error("Error initializing demo account:", error);
    }
  }

  private async performDemoKnowledgeSync(userId: number) {
    try {
      const { knowledgeExtractor } = await import("./knowledge-extractor");
      
      // Get all demo entries
      const allEntries = await this.getJournalEntries(userId, 100);
      let totalNodes = 0;
      let totalRelationships = 0;

      console.log(`Starting AI knowledge extraction for ${allEntries.length} demo entries...`);

      for (const entry of allEntries) {
        try {
          const existingNodes = await this.getKnowledgeNodes(userId);
          const extracted = await knowledgeExtractor.extractFromJournalEntry(entry, existingNodes);

          const savedNodes = [];
          for (const nodeData of extracted.nodes) {
            const node = await this.findOrCreateKnowledgeNode(
              userId,
              nodeData.type,
              nodeData.label
            );

            // Update node with source entry information
            await this.updateKnowledgeNode(node.id, {
              description: nodeData.description || node.description,
              confidence: Math.max(node.confidence ?? 0.8, nodeData.confidence),
              sourceEntryId: entry.id,
            });

            savedNodes.push(node);
            await this.createKnowledgeExtraction({
              userId,
              entryId: entry.id,
              nodeId: node.id,
              extractedText: nodeData.extractedText,
              extractionType: "node_creation",
              confidence: nodeData.confidence
            });
            totalNodes++;
          }

          for (const relData of extracted.relationships) {
            const fromNode = savedNodes.find(n => n.label === relData.fromNodeLabel);
            const toNode = savedNodes.find(n => n.label === relData.toNodeLabel);

            if (fromNode && toNode) {
              const relationship = await this.createKnowledgeRelationship({
                userId,
                fromNodeId: fromNode.id,
                toNodeId: toNode.id,
                type: relData.type,
                strength: relData.strength,
                confidence: relData.confidence,
                evidence: relData.evidence
              });
              totalRelationships++;

              await this.createKnowledgeExtraction({
                userId,
                entryId: entry.id,
                relationshipId: relationship.id,
                extractedText: relData.evidence,
                extractionType: "relationship_creation",
                confidence: relData.confidence
              });
            }
          }

          console.log(`Processed demo entry ${entry.id}: ${extracted.nodes.length} nodes, ${extracted.relationships.length} relationships`);
        } catch (error) {
          console.error(`Failed to process demo entry ${entry.id}:`, error);
        }
      }

      console.log(`Demo AI knowledge sync completed: ${totalNodes} nodes, ${totalRelationships} relationships from ${allEntries.length} entries`);
    } catch (error) {
      console.error("Error in demo AI knowledge sync:", error);
    }
  }

  private async createSyntheticKnowledgeGraph(userId: number) {
    // Create synthetic knowledge nodes that would be extracted from the journal entries
    const syntheticNodes = [
      { type: "Values", label: "Work-life balance", description: "Prioritizing quiet moments and personal time over constant productivity" },
      { type: "Goals", label: "Self-care routine", description: "Developing consistent practices like yoga and breathing techniques" },
      { type: "Habits", label: "Morning walks", description: "Regular peaceful walks through Golden Gate Park" },
      { type: "Feelings", label: "Anxiety management", description: "Learning to cope with general unease and uncertainty" },
      { type: "People", label: "Sister relationship", description: "Close family bond providing perspective and support" },
      { type: "Context", label: "Work stress", description: "Challenging project deadlines and manager expectations" },
      { type: "Desires", label: "Mental health support", description: "Considering therapy for stress management and growth" },
      { type: "Roles", label: "Neighbor helper", description: "Finding purpose in community connections and gardening" },
      { type: "Events", label: "Yoga discovery", description: "Trying new activities and embracing imperfection" },
      { type: "Values", label: "Friendship quality", description: "Deep meaningful connections that handle both joy and serious conversations" }
    ];

    const createdNodes = [];
    for (const nodeData of syntheticNodes) {
      const node = await this.createKnowledgeNode({
        userId,
        type: nodeData.type,
        label: nodeData.label,
        description: nodeData.description,
        confidence: 0.8,
        isExplicit: false,
        sourceEntryId: null
      });
      createdNodes.push(node);
    }

    // Create synthetic relationships between nodes
    const syntheticRelationships = [
      { from: "Work stress", to: "Anxiety management", type: "triggered_by", strength: 0.9 },
      { from: "Self-care routine", to: "Anxiety management", type: "supports", strength: 0.8 },
      { from: "Yoga discovery", to: "Self-care routine", type: "linked_to", strength: 0.7 },
      { from: "Sister relationship", to: "Mental health support", type: "supports", strength: 0.6 },
      { from: "Work-life balance", to: "Morning walks", type: "supports", strength: 0.7 },
      { from: "Friendship quality", to: "Mental health support", type: "linked_to", strength: 0.5 }
    ];

    for (const relData of syntheticRelationships) {
      const fromNode = createdNodes.find(n => n.label === relData.from);
      const toNode = createdNodes.find(n => n.label === relData.to);
      
      if (fromNode && toNode) {
        await this.createKnowledgeRelationship({
          userId,
          fromNodeId: fromNode.id,
          toNodeId: toNode.id,
          type: relData.type,
          strength: relData.strength,
          confidence: 0.8,
          evidence: `Synthetic relationship derived from demo journal analysis`,
          sourceEntryId: null
        });
      }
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

  async deleteUser(id: number): Promise<void> {
    // Delete user sessions first
    await db.delete(userSessions).where(eq(userSessions.userId, id));
    
    // Delete user and all related data (cascading delete should handle this)
    await db.delete(users).where(eq(users.id, id));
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

  async deleteKnowledgeNode(id: number): Promise<void> {
    await this.ensureInitialized();
    
    // Delete relationships involving this node first
    await db.delete(knowledgeRelationships)
      .where(
        or(
          eq(knowledgeRelationships.fromNodeId, id),
          eq(knowledgeRelationships.toNodeId, id)
        )
      );
    
    // Delete the node
    await db.delete(knowledgeNodes)
      .where(eq(knowledgeNodes.id, id));
  }

  async deleteKnowledgeRelationship(id: number): Promise<void> {
    await this.ensureInitialized();
    
    await db.delete(knowledgeRelationships)
      .where(eq(knowledgeRelationships.id, id));
  }

  async clearKnowledgeExtractions(userId: number): Promise<void> {
    await this.ensureInitialized();
    
    await db.delete(knowledgeExtractions)
      .where(eq(knowledgeExtractions.userId, userId));
  }

  // Notes operations
  async createNotesEntry(entry: InsertNotesEntry): Promise<NotesEntry> {
    await this.ensureInitialized();
    
    const [newEntry] = await db
      .insert(notesEntries)
      .values(entry)
      .returning();
    return newEntry;
  }

  async getNotesEntries(userId: number, limit?: number): Promise<NotesEntry[]> {
    await this.ensureInitialized();
    
    if (limit) {
      return await db
        .select()
        .from(notesEntries)
        .where(eq(notesEntries.userId, userId))
        .orderBy(desc(notesEntries.createdAt))
        .limit(limit);
    }
    
    return await db
      .select()
      .from(notesEntries)
      .where(eq(notesEntries.userId, userId))
      .orderBy(desc(notesEntries.createdAt));
  }

  async getNotesEntry(id: number): Promise<NotesEntry | undefined> {
    await this.ensureInitialized();
    
    const [entry] = await db
      .select()
      .from(notesEntries)
      .where(eq(notesEntries.id, id));
    return entry;
  }

  async updateNotesEntry(id: number, updates: Partial<NotesEntry>): Promise<NotesEntry | undefined> {
    await this.ensureInitialized();
    
    const [updatedEntry] = await db
      .update(notesEntries)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(notesEntries.id, id))
      .returning();
    return updatedEntry;
  }

  async deleteNotesEntry(id: number): Promise<NotesEntry | undefined> {
    await this.ensureInitialized();
    
    const [deletedEntry] = await db
      .delete(notesEntries)
      .where(eq(notesEntries.id, id))
      .returning();
    return deletedEntry;
  }
}

export const storage = new DatabaseStorage();

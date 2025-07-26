import type { Express } from "express";
import { createServer, type Server } from "http";
import cookieParser from "cookie-parser";
import { storage } from "./storage";
import { insertJournalEntrySchema, insertChatMessageSchema, insertUserSchema, insertNotesEntrySchema } from "@shared/schema";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { knowledgeExtractor } from "./knowledge-extractor";
import { authService, authenticateUser, optionalAuth, type AuthenticatedRequest } from "./auth";
import { z } from "zod";
import OpenAI from "openai";
import multer from "multer";
import fs from "fs";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY || "");
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Configure multer for file uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 25 * 1024 * 1024 } // 25MB limit
});

// Helper function to check if user is in demo mode
function isDemoUser(req: AuthenticatedRequest): boolean {
  return req.user?.username === "demo@mananai.com";
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Add cookie parser middleware
  app.use(cookieParser());

  // Authentication routes
  const loginSchema = z.object({
    username: z.string().min(3),
    password: z.string().min(6),
  });

  const registerSchema = insertUserSchema.extend({
    password: z.string().min(6),
  });

  // Register new user with automatic demo data migration
  app.post("/api/auth/register", async (req, res) => {
    try {
      const registerData = z.object({
        email: z.string().email("Please enter a valid email address"),
        password: z.string().min(6, "Password must be at least 6 characters"),
      }).parse(req.body);

      const result = await authService.register(
        registerData.email,
        registerData.email,
        registerData.password
      );



      // Set session cookie
      res.cookie("sessionToken", result.sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      res.json({ user: result.user });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Registration failed" });
    }
  });

  // Login user
  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = z.object({
        email: z.string().email("Please enter a valid email address"),
        password: z.string().min(1, "Password is required"),
      }).parse(req.body);
      const result = await authService.login(data.email, data.password);

      // Set session cookie
      res.cookie("sessionToken", result.sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      res.json({ user: result.user });
    } catch (error) {
      res.status(401).json({ error: error instanceof Error ? error.message : "Login failed" });
    }
  });

  // Logout user
  app.post("/api/auth/logout", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const sessionToken = req.cookies?.sessionToken;
      if (sessionToken) {
        await authService.revokeSession(sessionToken);
      }
      res.clearCookie("sessionToken");
      res.json({ message: "Logged out successfully" });
    } catch (error) {
      res.status(500).json({ error: "Logout failed" });
    }
  });

  // Get current user
  app.get("/api/auth/user", authenticateUser, async (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // Mock user ID for demo (fallback for existing demo user)
  const DEMO_USER_ID = 1;

  // Ensure demo user exists for backward compatibility
  let demoUser = await storage.getUserByUsername("demo");
  if (!demoUser) {
    demoUser = await storage.createUser({ 
      username: "demo", 
      email: "demo@example.com",
      password: "$2b$12$dummy.hash.for.demo.user", // Will be properly hashed in auth
      name: "Demo User"
    });
  }

  // Get journal entries
  app.get("/api/journal-entries", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const entries = await storage.getJournalEntries(req.user!.id, limit);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching journal entries:", error);
      res.status(500).json({ error: "Failed to fetch journal entries" });
    }
  });

  // Create journal entry
  app.post("/api/journal-entries", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      // Handle custom entry date if provided
      const entryData: any = {
        ...req.body,
        userId: req.user!.id,
      };
      
      // Handle timestamp conversion - accept both entryDate and timestamp fields
      if (req.body.entryDate) {
        entryData.timestamp = new Date(req.body.entryDate);
      } else if (req.body.timestamp) {
        entryData.timestamp = new Date(req.body.timestamp);
      }
      
      // Validate without timestamp, then add it back after validation
      const { timestamp, ...dataWithoutTimestamp } = entryData;
      const validatedEntry = insertJournalEntrySchema.omit({ timestamp: true }).parse(dataWithoutTimestamp);
      
      // Add back the properly converted timestamp
      const entryWithTimestamp = validatedEntry as any;
      if (timestamp) {
        entryWithTimestamp.timestamp = timestamp;
      }

      // Analyze sentiment using Google Generative AI (disabled for demo users)
      let sentimentScore = null;
      let sentimentLabel = null;
      let emotions: string[] = [];
      let generatedTitle = null;

      if (validatedEntry.content && !isDemoUser(req)) {
        try {
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
          
          // Generate title
          const titlePrompt = `Create a short, meaningful title (max 50 characters) for this journal entry. The title should capture the main theme or feeling. Return only the title text, no quotes or extra formatting.

Journal entry: "${validatedEntry.content}"`;

          try {
            const titleResult = await model.generateContent(titlePrompt);
            const titleResponse = await titleResult.response;
            generatedTitle = titleResponse.text().trim().replace(/^["']|["']$/g, ''); // Remove quotes if present
          } catch (titleError) {
            console.error("Error generating title:", titleError);
          }
          
          const sentimentPrompt = `Analyze the sentiment and emotions in this journal entry. Return a JSON response with:
          - sentiment_score: number between 1-10 (1=very negative, 5=neutral, 10=very positive)
          - sentiment_label: "positive", "negative", or "neutral"
          - emotions: array of 1-3 primary emotions detected (e.g., ["grateful", "excited", "anxious"])
          
          Journal entry: "${validatedEntry.content}"
          
          Respond only with valid JSON.`;

          const result = await model.generateContent(sentimentPrompt);
          const response = await result.response;
          const text = response.text();
          
          try {
            // Clean the response to remove markdown formatting
            const cleanedText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
            const analysis = JSON.parse(cleanedText);
            sentimentScore = analysis.sentiment_score;
            sentimentLabel = analysis.sentiment_label;
            emotions = analysis.emotions || [];
          } catch (parseError) {
            console.error("Error parsing AI response:", parseError);
            console.error("Raw response:", text);
          }
        } catch (aiError) {
          console.error("Error with AI sentiment analysis:", aiError);
        }
      }

      const entry = await storage.createJournalEntry({
        ...entryWithTimestamp,
        title: generatedTitle || undefined,
        sentimentScore,
        sentimentLabel,
        emotions,
      });

      // Automatically extract knowledge from the new entry (async, don't wait) - disabled for demo users
      if (!isDemoUser(req)) {
        setImmediate(async () => {
          try {
            const existingNodes = await storage.getKnowledgeNodes(req.user!.id);
            const extracted = await knowledgeExtractor.extractFromJournalEntry(entry, existingNodes);
          
          // Process extracted nodes with temporal features
          for (const nodeData of extracted.nodes) {
            const existingNode = existingNodes.find(n => 
              n.type === nodeData.type && n.label === nodeData.label
            );

            if (existingNode) {
              // Reinforce existing node
              await storage.updateKnowledgeNode(existingNode.id, {
                reinforcementCount: (existingNode.reinforcementCount || 1) + 1,
                lastSeenAt: new Date(),
                confidence: Math.min(1.0, (existingNode.confidence || 0.8) + 0.1),
                decayFactor: 1.0, // Reset decay when reinforced
                description: nodeData.description || existingNode.description,
              });
            } else {
              // Create new node
              const newNode = await storage.createKnowledgeNode({
                userId: req.user!.id,
                type: nodeData.type,
                label: nodeData.label,
                description: nodeData.description,
                confidence: nodeData.confidence,
                isExplicit: false,
                sourceEntryId: entry.id,
                reinforcementCount: 1,
                lastSeenAt: new Date(),
                firstSeenAt: new Date(),
                decayFactor: 1.0,
                metadata: nodeData.metadata ? JSON.stringify(nodeData.metadata) : undefined,
              });

              // Track extraction
              await storage.createKnowledgeExtraction({
                userId: req.user!.id,
                entryId: entry.id,
                nodeId: newNode.id,
                extractedText: nodeData.extractedText,
                extractionType: "node_creation",
                confidence: nodeData.confidence,
              });
            }
          }

          // Process relationships with temporal features
          const currentNodes = await storage.getKnowledgeNodes(req.user!.id);
          for (const relData of extracted.relationships) {
            const fromNode = currentNodes.find(n => n.label === relData.fromNodeLabel);
            const toNode = currentNodes.find(n => n.label === relData.toNodeLabel);

            if (fromNode && toNode) {
              // Check if relationship already exists
              const existingRels = await storage.getKnowledgeRelationships(req.user!.id);
              const existingRel = existingRels.find(r => 
                r.fromNodeId === fromNode.id && 
                r.toNodeId === toNode.id && 
                r.type === relData.type
              );

              if (existingRel) {
                // Reinforce existing relationship
                await storage.updateKnowledgeRelationship(existingRel.id, {
                  reinforcementCount: (existingRel.reinforcementCount || 1) + 1,
                  lastSeenAt: new Date(),
                  strength: Math.min(1.0, (existingRel.strength || 0.5) + 0.1),
                  temporalWeight: 1.0, // Reset temporal weight when reinforced
                });
              } else {
                // Create new relationship
                const newRel = await storage.createKnowledgeRelationship({
                  userId: req.user!.id,
                  fromNodeId: fromNode.id,
                  toNodeId: toNode.id,
                  type: relData.type,
                  strength: relData.strength,
                  confidence: relData.confidence,
                  evidence: relData.evidence,
                  sourceEntryId: entry.id,
                  reinforcementCount: 1,
                  lastSeenAt: new Date(),
                  firstSeenAt: new Date(),
                  temporalWeight: 1.0,
                });

                // Track extraction
                await storage.createKnowledgeExtraction({
                  userId: req.user!.id,
                  entryId: entry.id,
                  relationshipId: newRel.id,
                  extractedText: relData.evidence,
                  extractionType: "relationship_creation",
                  confidence: relData.confidence,
                });
              }
            }
          }

          console.log(`Auto-extracted knowledge from entry ${entry.id}: ${extracted.nodes.length} nodes, ${extracted.relationships.length} relationships`);
        } catch (error) {
          console.error(`Failed to auto-extract knowledge from entry ${entry.id}:`, error);
          console.error('Full error:', JSON.stringify(error, null, 2));
        }
        });
      }

      res.json(entry);
    } catch (error) {
      console.error("Error creating journal entry:", error);
      res.status(500).json({ error: "Failed to create journal entry" });
    }
  });

  // Get single journal entry
  app.get("/api/journal-entries/:id", async (req, res) => {
    try {
      const entryId = parseInt(req.params.id);
      const entry = await storage.getJournalEntry(entryId);
      
      if (!entry) {
        return res.status(404).json({ error: "Journal entry not found" });
      }
      
      res.json(entry);
    } catch (error) {
      console.error("Error fetching journal entry:", error);
      res.status(500).json({ error: "Failed to fetch journal entry" });
    }
  });

  // Update journal entry
  app.patch("/api/journal-entries/:id", async (req, res) => {
    try {
      const entryId = parseInt(req.params.id);
      let updates = { ...req.body };
      
      // Convert timestamp string to Date object if present
      if (updates.timestamp) {
        updates.timestamp = new Date(updates.timestamp);
      }
      
      console.log("Updating entry", entryId, "with updates:", updates);
      
      const updatedEntry = await storage.updateJournalEntry(entryId, updates);
      
      if (!updatedEntry) {
        return res.status(404).json({ error: "Journal entry not found" });
      }
      
      console.log("Updated entry result:", updatedEntry);
      res.json(updatedEntry);
    } catch (error) {
      console.error("Error updating journal entry:", error);
      res.status(500).json({ error: "Failed to update journal entry" });
    }
  });

  // Generate titles for all entries
  app.post("/api/journal-entries/generate-titles", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      // Restrict AI features for demo users
      if (isDemoUser(req)) {
        return res.status(403).json({ 
          error: "Title generation is disabled for demo accounts. Please register for full access." 
        });
      }

      const entries = await storage.getJournalEntries(req.user!.id, 100); // Get all entries
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      let updatedCount = 0;

      for (const entry of entries) {
        if (!entry.title && entry.content) {
          try {
            const titlePrompt = `Create a short, meaningful title (max 50 characters) for this journal entry. The title should capture the main theme or feeling. Return only the title text, no quotes or extra formatting.

Journal entry: "${entry.content}"`;

            const titleResult = await model.generateContent(titlePrompt);
            const titleResponse = await titleResult.response;
            const generatedTitle = titleResponse.text().trim().replace(/^["']|["']$/g, '');

            await storage.updateJournalEntry(entry.id, { title: generatedTitle });
            updatedCount++;
            console.log(`Generated title for entry ${entry.id}: "${generatedTitle}"`);
          } catch (error) {
            console.error(`Failed to generate title for entry ${entry.id}:`, error);
          }
        }
      }

      res.json({ message: `Generated titles for ${updatedCount} entries` });
    } catch (error) {
      console.error("Error generating titles:", error);
      res.status(500).json({ error: "Failed to generate titles" });
    }
  });

  // Delete journal entry
  app.delete("/api/journal-entries/:id", async (req, res) => {
    try {
      const entryId = parseInt(req.params.id);
      const deletedEntry = await storage.deleteJournalEntry(entryId);
      
      if (!deletedEntry) {
        return res.status(404).json({ error: "Journal entry not found" });
      }

      // Clean up associated knowledge graph data
      await storage.cleanupKnowledgeForDeletedEntry(entryId);
      
      res.json({ message: "Journal entry deleted successfully" });
    } catch (error) {
      console.error("Error deleting journal entry:", error);
      res.status(500).json({ error: "Failed to delete journal entry" });
    }
  });

  // Get AI reflection for entry
  app.get("/api/journal-entries/:id/reflection", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const entryId = parseInt(req.params.id);
      let reflection = await storage.getAIReflection(entryId);
      
      if (!reflection && !isDemoUser(req)) {
        // Generate new reflection
        const entry = await storage.getJournalEntry(entryId);
        if (!entry) {
          return res.status(404).json({ error: "Journal entry not found" });
        }

        try {
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
          
          const reflectionPrompt = `As an empathetic AI journal coach, provide a thoughtful reflection on this journal entry. Be supportive, insightful, and encourage self-reflection. Ask a follow-up question to continue the conversation. Keep it conversational and under 300 words.

Format your response with proper markdown formatting:
- Use ## headers for main sections
- Use bullet points (•) for lists  
- Add appropriate emojis to enhance readability
- Include proper spacing between sections
- Make it visually engaging like ChatGPT responses

Structure your response with:
1. Brief acknowledgment with what comes through clearly
2. Main reflection section with 2-3 key themes using headers
3. Supportive conclusion with follow-up question

Example format:
"Thank you for sharing this 💜 Here's what comes through clearly: [key themes]

## 🎯 Key Themes

### [Theme 1 with emoji]
[insight and reflection]

### [Theme 2 with emoji] 
[insight and reflection]

## 💭 Moving Forward
[Supportive conclusion with follow-up question]"

Journal entry: "${entry.content}"`;

          const result = await model.generateContent(reflectionPrompt);
          const response = await result.response;
          const reflectionText = response.text();
          
          reflection = await storage.createAIReflection(entryId, reflectionText);
        } catch (aiError) {
          console.error("Error generating AI reflection:", aiError);
          return res.status(500).json({ error: "Failed to generate AI reflection" });
        }
      }

      res.json(reflection);
    } catch (error) {
      console.error("Error fetching AI reflection:", error);
      res.status(500).json({ error: "Failed to fetch AI reflection" });
    }
  });

  // Chat with AI
  app.post("/api/chat", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      // Restrict AI features for demo users
      if (isDemoUser(req)) {
        return res.status(403).json({ 
          error: "AI chat features are disabled for demo accounts. Please register for full access." 
        });
      }
      const validatedMessage = insertChatMessageSchema.parse({
        ...req.body,
        isUser: true,
      });

      // Save user message
      const userMessage = await storage.createChatMessage(validatedMessage);

      // Generate AI response
      try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        
        // Get recent chat history for context
        const recentMessages = await storage.getChatMessages(validatedMessage.entryId ?? undefined);
        const conversationHistory = recentMessages
          .slice(-10) // Last 10 messages
          .map(msg => `${msg.isUser ? 'User' : 'AI'}: ${msg.message}`)
          .join('\n');

        const chatPrompt = `As an empathetic AI journal coach, continue this conversation naturally, being supportive and insightful. Ask thoughtful follow-up questions and provide gentle guidance. Keep responses under 150 words and maintain a warm, conversational tone.

Format your response with markdown formatting:
- Use appropriate emojis to enhance readability
- Use bullet points (•) when listing items
- Include proper spacing for readability
- Make it visually engaging

Conversation history:
${conversationHistory}
User: ${validatedMessage.message}`;

        const result = await model.generateContent(chatPrompt);
        const response = await result.response;
        const aiResponseText = response.text();

        // Save AI response
        const aiMessage = await storage.createChatMessage({
          entryId: validatedMessage.entryId,
          isUser: false,
          message: aiResponseText,
        });

        res.json({ userMessage, aiMessage });
      } catch (aiError) {
        console.error("Error generating AI response:", aiError);
        res.status(500).json({ error: "Failed to generate AI response" });
      }
    } catch (error) {
      console.error("Error in chat:", error);
      res.status(500).json({ error: "Failed to process chat message" });
    }
  });

  // Get chat messages
  app.get("/api/chat", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const entryId = req.query.entryId ? parseInt(req.query.entryId as string) : undefined;
      if (!entryId) {
        return res.json([]);
      }
      
      // Get the original journal entry
      const journalEntry = await storage.getJournalEntry(entryId);
      if (!journalEntry) {
        return res.json([]);
      }
      
      // Get chat messages for this specific entry only
      const chatMessages = await storage.getChatMessages(entryId);
      
      // Create the conversation starting with the original journal entry
      const allMessages = [
        {
          id: `entry-${entryId}`,
          entryId: entryId,
          isUser: true,
          message: journalEntry.content,
          timestamp: journalEntry.timestamp,
          audioData: journalEntry.audioData,
          audioMimeType: journalEntry.audioMimeType,
          audioDuration: journalEntry.audioDuration
        },
        ...chatMessages
      ];
      
      res.json(allMessages);
    } catch (error) {
      console.error("Error fetching chat messages:", error);
      res.status(500).json({ error: "Failed to fetch chat messages" });
    }
  });

  // Whisper transcription endpoint
  app.post("/api/transcribe", authenticateUser, upload.single('audio'), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No audio file provided" });
      }

      console.log("Transcribing audio file:", req.file.filename, "size:", req.file.size);

      const transcription = await openai.audio.transcriptions.create({
        file: fs.createReadStream(req.file.path),
        model: "whisper-1",
        language: "en",
        prompt: "This is a personal journal entry. Please provide accurate transcription with proper punctuation and capitalization for names like Tushar, Alex, Manan, and other proper nouns.",
      });

      // Clean up uploaded file
      fs.unlinkSync(req.file.path);

      res.json({ text: transcription.text });
    } catch (error) {
      console.error("Transcription error:", error);
      
      // Clean up file if it exists
      if (req.file?.path) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (cleanupError) {
          console.error("Failed to cleanup file:", cleanupError);
        }
      }
      
      res.status(500).json({ error: "Transcription failed" });
    }
  });

  // Get daily prompt - hyper-personalized based on onboarding data
  app.get("/api/daily-prompt", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.user!.id;
      
      // Get user's onboarding data to personalize prompt
      const user = await storage.getUser(userId);
      const onboardingData = user?.onboardingData ? JSON.parse(user.onboardingData) : null;
      
      let personalizedPrompt = null;
      
      if (onboardingData) {
        // Generate hyper-personalized prompt based on their specific inputs
        const { name, currentFocus, focusReason, challenges, goalSuccess, coreValue, currentMood } = onboardingData;
        const firstName = name?.split(' ')[0] || 'friend';
        
        // Create deeply personal prompts based on their specific situation
        const personalizedPrompts = [];
        
        if (currentFocus && goalSuccess) {
          personalizedPrompts.push(
            `${firstName}, you're working toward ${currentFocus.toLowerCase()}. What's one small action today that moves you closer to ${goalSuccess.toLowerCase()}?`,
            `Given your focus on ${currentFocus.toLowerCase()}, what's the most important thing you could reflect on right now?`,
            `You mentioned wanting ${goalSuccess.toLowerCase()}. What would your future self who achieved this tell you about today?`
          );
        }
        
        if (challenges && currentFocus) {
          personalizedPrompts.push(
            `You identified that ${challenges.toLowerCase()} holds you back from ${currentFocus.toLowerCase()}. What's one way you pushed through that today?`,
            `Knowing that ${challenges.toLowerCase()} is a challenge, how are you showing up differently for your goal of ${currentFocus.toLowerCase()}?`
          );
        }
        
        if (coreValue && currentFocus) {
          personalizedPrompts.push(
            `Your values around ${coreValue.toLowerCase()} guide your decisions. How did they show up in pursuing ${currentFocus.toLowerCase()} today?`,
            `Reflecting on ${coreValue.toLowerCase()} being important to you, what decision aligned with this value recently?`
          );
        }
        
        if (focusReason && currentFocus) {
          personalizedPrompts.push(
            `You're focused on ${currentFocus.toLowerCase()} because ${focusReason.toLowerCase()}. How is that 'why' motivating you right now?`,
            `Since ${focusReason.toLowerCase()}, what progress toward ${currentFocus.toLowerCase()} are you most proud of?`
          );
        }
        
        // Universal personalized prompts with their name and context
        personalizedPrompts.push(
          `${firstName}, what's the most honest thing you could tell yourself about where you are right now?`,
          `Looking at your journey toward ${currentFocus || 'your goals'}, ${firstName}, what are you learning about yourself?`,
          `${firstName}, if you could release one limiting belief today, what would it be and how would that change things?`
        );
        
        // Select prompt based on day
        if (personalizedPrompts.length > 0) {
          const today = new Date();
          const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);
          const promptIndex = dayOfYear % personalizedPrompts.length;
          personalizedPrompt = personalizedPrompts[promptIndex];
        }
      }
      
      // Fallback to generic prompts if no onboarding data
      if (!personalizedPrompt) {
        const genericPrompts = [
          "What's on your mind right now?",
          "How are you feeling today, and what's behind that feeling?",
          "What's one thing you're grateful for in this moment?",
          "What's something you've been thinking about that you'd like to explore?",
          "If you could tell someone exactly how you're feeling, what would you say?",
          "What's one thing you want to remember about today?",
          "What's been weighing on you that you'd like to process?",
          "How do you want to show up for yourself right now?",
          "What would help you feel more at peace today?",
          "What's one insight you've gained recently that matters to you?"
        ];
        
        const today = new Date();
        const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);
        const promptIndex = dayOfYear % genericPrompts.length;
        personalizedPrompt = genericPrompts[promptIndex];
      }
      
      res.json({ 
        id: Math.floor(Date.now() / 1000),
        prompt: personalizedPrompt,
        date: new Date().toISOString().split('T')[0],
        isPersonalized: !!onboardingData
      });
    } catch (error) {
      console.error('Error generating daily prompt:', error);
      res.json({ 
        id: 1,
        prompt: "What's on your mind right now?",
        date: new Date().toISOString().split('T')[0],
        isPersonalized: false
      });
    }
  });

  // Get user stats and insights
  app.get("/api/insights", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const daysParam = req.query.days as string;
      const days = daysParam ? parseInt(daysParam) : undefined; // undefined means all time
      const stats = await storage.getUserStats(req.user!.id, days);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching insights:", error);
      res.status(500).json({ error: "Failed to fetch insights" });
    }
  });

  // Get journal entries by emotion
  app.get("/api/journal-entries/by-emotion/:emotion", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const emotion = req.params.emotion.toLowerCase();
      const entries = await storage.getJournalEntries(req.user!.id, 100); // Get more entries to filter
      
      // Filter entries that contain the specific emotion
      const entriesWithEmotion = entries.filter(entry => 
        entry.emotions && entry.emotions.some(e => e.toLowerCase() === emotion)
      );
      
      res.json(entriesWithEmotion);
    } catch (error) {
      console.error("Error fetching entries by emotion:", error);
      res.status(500).json({ error: "Failed to fetch entries by emotion" });
    }
  });

  // Get AI recommendations
  app.get("/api/recommendations", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const recentEntries = await storage.getJournalEntries(req.user!.id, 5);
      const stats = await storage.getUserStats(req.user!.id, 7);

      if (recentEntries.length === 0) {
        return res.json([
          {
            id: 1,
            title: "Start Your First Entry",
            description: "Begin your journaling journey with a simple reflection",
            icon: "fas fa-edit",
            action: "Start Writing"
          }
        ]);
      }

      try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        
        const recommendationsPrompt = `Based on this user's recent journal entries and emotional patterns, suggest 2-3 personalized wellness recommendations. Return a JSON array of recommendations, each with:
        - title: short recommendation title
        - description: brief explanation (under 50 words)
        - icon: FontAwesome icon class (e.g., "fas fa-leaf")
        - action: call-to-action text

        Recent entries sentiment: ${stats.averageSentiment}/10
        Top emotions: ${Object.keys(stats.emotionBreakdown).slice(0, 3).join(', ')}
        Entry count: ${stats.totalEntries}

        Respond only with valid JSON array.`;

        const result = await model.generateContent(recommendationsPrompt);
        const response = await result.response;
        const text = response.text();
        
        try {
          const recommendations = JSON.parse(text);
          res.json(recommendations);
        } catch (parseError) {
          // Fallback recommendations
          res.json([
            {
              id: 1,
              title: "Mindful Breathing",
              description: "Take 5 minutes for deep breathing to center yourself",
              icon: "fas fa-leaf",
              action: "Try Now"
            },
            {
              id: 2,
              title: "Gratitude Practice",
              description: "Reflect on three things you're grateful for today",
              icon: "fas fa-heart",
              action: "Start Practice"
            }
          ]);
        }
      } catch (aiError) {
        console.error("Error generating recommendations:", aiError);
        // Fallback recommendations
        res.json([
          {
            id: 1,
            title: "Continue Journaling",
            description: "Keep up your great journaling habit",
            icon: "fas fa-edit",
            action: "Write Entry"
          }
        ]);
      }
    } catch (error) {
      console.error("Error fetching recommendations:", error);
      res.status(500).json({ error: "Failed to fetch recommendations" });
    }
  });

  // Notes API routes
  
  // Get all notes for authenticated user
  app.get("/api/notes", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      // CRITICAL: No caching for user-specific data to prevent cross-user data leakage
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
      
      const notes = await storage.getNotesEntries(req.user!.id);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching notes:", error);
      res.status(500).json({ error: "Failed to fetch notes" });
    }
  });

  // Create new note
  app.post("/api/notes", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const noteData = insertNotesEntrySchema.parse({
        ...req.body,
        userId: req.user!.id
      });

      // AI Analysis for sentiment and emotions (only if not demo user)
      let sentimentScore = null;
      let sentimentLabel = null;
      let emotions = null;

      if (!isDemoUser(req) && noteData.content && noteData.content.length > 10) {
        try {
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
          
          const sentimentPrompt = `Analyze the sentiment and emotions in this note. Respond only with JSON in this exact format:
          {
            "sentiment": number between 0 and 1 (0=very negative, 0.5=neutral, 1=very positive),
            "label": "positive" | "negative" | "neutral",
            "emotions": ["emotion1", "emotion2", "emotion3"] (max 3 emotions from: joy, sadness, anger, fear, surprise, disgust, trust, anticipation, excitement, anxiety, contentment, frustration)
          }
          
          Note content: "${noteData.content.substring(0, 1000)}"`;

          const result = await model.generateContent(sentimentPrompt);
          const response = await result.response;
          const analysis = JSON.parse(response.text());
          
          sentimentScore = analysis.sentiment;
          sentimentLabel = analysis.label;
          emotions = JSON.stringify(analysis.emotions);
        } catch (aiError) {
          console.error("AI analysis failed for note:", aiError);
          // Continue without AI analysis
        }
      }

      const noteWithAnalysis = {
        ...noteData,
        sentimentScore,
        sentimentLabel,
        emotions
      };

      const newNote = await storage.createNotesEntry(noteWithAnalysis);

      // Trigger knowledge extraction for the note content (only if not demo user)
      if (!isDemoUser(req) && newNote.content && newNote.content.length > 20) {
        try {
          // Convert note to journal entry format for knowledge extraction
          const noteAsEntry = {
            id: newNote.id,
            userId: newNote.userId,
            title: newNote.title,
            content: newNote.content,
            createdAt: newNote.createdAt,
            updatedAt: newNote.updatedAt,
            transcription: null,
            sentimentScore: newNote.sentimentScore,
            sentimentLabel: newNote.sentimentLabel,
            emotions: newNote.emotions,
            audioData: null,
            audioMimeType: null,
            audioDuration: null,
            timestamp: newNote.createdAt
          };

          const existingNodes = await storage.getKnowledgeNodes(req.user!.id);
          const extracted = await knowledgeExtractor.extractFromJournalEntry(noteAsEntry, existingNodes);

          // Save extracted knowledge nodes and relationships
          for (const nodeData of extracted.nodes) {
            const node = await storage.findOrCreateKnowledgeNode(
              req.user!.id,
              nodeData.type,
              nodeData.label
            );

            await storage.updateKnowledgeNode(node.id, {
              description: nodeData.description || node.description,
              confidence: Math.max(node.confidence ?? 0.8, nodeData.confidence),
              sourceEntryId: newNote.id,
            });

            await storage.createKnowledgeExtraction({
              userId: req.user!.id,
              entryId: newNote.id,
              nodeId: node.id,
              extractedText: nodeData.extractedText,
              extractionType: "node_creation",
              confidence: nodeData.confidence
            });
          }

          for (const relData of extracted.relationships) {
            // Find nodes by label since knowledge extractor returns labels
            const fromNode = await storage.getKnowledgeNodes(req.user!.id);
            const toNode = await storage.getKnowledgeNodes(req.user!.id);
            
            const fromNodeMatch = fromNode.find(n => n.label === relData.fromNodeLabel);
            const toNodeMatch = toNode.find(n => n.label === relData.toNodeLabel);
            
            if (fromNodeMatch && toNodeMatch) {
              const relationship = await storage.createKnowledgeRelationship({
                userId: req.user!.id,
                fromNodeId: fromNodeMatch.id,
                toNodeId: toNodeMatch.id,
                type: relData.type,
                strength: relData.strength,
                confidence: relData.confidence,
                evidence: relData.evidence,
                sourceEntryId: newNote.id
              });

              await storage.createKnowledgeExtraction({
                userId: req.user!.id,
                entryId: newNote.id,
                relationshipId: relationship.id,
                extractedText: relData.evidence,
                extractionType: "relationship_creation",
                confidence: relData.confidence
              });
            }
          }
        } catch (extractionError) {
          console.error("Knowledge extraction failed for note:", extractionError);
          // Continue without knowledge extraction
        }
      }

      res.json(newNote);
    } catch (error) {
      console.error("Error creating note:", error);
      res.status(500).json({ error: "Failed to create note" });
    }
  });

  // Update existing note
  app.patch("/api/notes/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const noteId = parseInt(req.params.id);
      
      // Verify ownership
      const existingNote = await storage.getNotesEntry(noteId);
      if (!existingNote || existingNote.userId !== req.user!.id) {
        return res.status(404).json({ error: "Note not found" });
      }

      const updateData = {
        title: req.body.title,
        content: req.body.content,
      };

      const updatedNote = await storage.updateNotesEntry(noteId, updateData);
      
      if (!updatedNote) {
        return res.status(404).json({ error: "Note not found" });
      }

      res.json(updatedNote);
    } catch (error) {
      console.error("Error updating note:", error);
      res.status(500).json({ error: "Failed to update note" });
    }
  });

  // Delete note
  app.delete("/api/notes/:id", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const noteId = parseInt(req.params.id);
      
      // Verify ownership
      const existingNote = await storage.getNotesEntry(noteId);
      if (!existingNote || existingNote.userId !== req.user!.id) {
        return res.status(404).json({ error: "Note not found" });
      }

      const deletedNote = await storage.deleteNotesEntry(noteId);
      
      if (!deletedNote) {
        return res.status(404).json({ error: "Note not found" });
      }

      // Clean up any knowledge graph data associated with this note
      await storage.cleanupKnowledgeForDeletedEntry(noteId);

      res.json({ message: "Note deleted successfully" });
    } catch (error) {
      console.error("Error deleting note:", error);
      res.status(500).json({ error: "Failed to delete note" });
    }
  });

  // Knowledge Graph API routes

  // Get knowledge graph for user (NO CACHING - user-specific data)
  app.get("/api/knowledge-graph", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      // CRITICAL: No caching for user-specific data to prevent cross-user data leakage
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
      
      const graph = await storage.getKnowledgeGraph(req.user!.id);
      res.json(graph);
    } catch (error) {
      console.error("Error fetching knowledge graph:", error);
      res.status(500).json({ error: "Failed to fetch knowledge graph" });
    }
  });

  // Get knowledge nodes by type
  app.get("/api/knowledge-nodes", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const type = req.query.type as string;
      const nodes = await storage.getKnowledgeNodes(req.user!.id, type);
      res.json(nodes);
    } catch (error) {
      console.error("Error fetching knowledge nodes:", error);
      res.status(500).json({ error: "Failed to fetch knowledge nodes" });
    }
  });

  // Get knowledge graph statistics and metadata
  app.get("/api/knowledge-graph/stats", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const [allEntries, allExtractions] = await Promise.all([
        storage.getJournalEntries(req.user!.id, 100),
        storage.getAllKnowledgeExtractions(req.user!.id)
      ]);

      const processedEntryIds = Array.from(new Set(allExtractions.map(e => e.entryId)));
      const totalEntries = allEntries.length;
      const processedEntries = processedEntryIds.length;
      const percentageProcessed = totalEntries > 0 ? Math.round((processedEntries / totalEntries) * 100) : 0;
      
      // Get last extraction timestamp
      const lastExtraction = allExtractions.length > 0 ? allExtractions[allExtractions.length - 1].createdAt : null;

      res.json({
        totalEntries,
        processedEntries,
        percentageProcessed,
        unprocessedEntries: totalEntries - processedEntries,
        lastExtracted: lastExtraction
      });
    } catch (error) {
      console.error("Error fetching knowledge graph stats:", error);
      res.status(500).json({ error: "Failed to fetch knowledge graph statistics" });
    }
  });

  // Admin-only: Sync demo knowledge graph (bypass demo restrictions)
  app.post("/api/admin/sync-demo-knowledge", async (req, res) => {
    try {
      const DEMO_USER_ID = 1;
      
      // Get all demo entries and already processed entries
      const [allEntries, allExtractions] = await Promise.all([
        storage.getJournalEntries(DEMO_USER_ID, 100),
        storage.getAllKnowledgeExtractions(DEMO_USER_ID)
      ]);

      const processedEntryIds = Array.from(new Set(allExtractions.map(e => e.entryId)));

      // Find unprocessed entries
      const unprocessedEntries = allEntries.filter(entry => 
        !processedEntryIds.includes(entry.id)
      );

      if (unprocessedEntries.length === 0) {
        return res.json({
          message: "All demo entries have been processed",
          processedEntries: 0,
          totalEntries: allEntries.length
        });
      }

      let totalNodes = 0;
      let totalRelationships = 0;

      for (const entry of unprocessedEntries) {
        try {
          const existingNodes = await storage.getKnowledgeNodes(DEMO_USER_ID);
          const extracted = await knowledgeExtractor.extractFromJournalEntry(entry, existingNodes);

          const savedNodes = [];
          for (const nodeData of extracted.nodes) {
            const node = await storage.findOrCreateKnowledgeNode(
              DEMO_USER_ID,
              nodeData.type,
              nodeData.label
            );

            // Update node with source entry information
            await storage.updateKnowledgeNode(node.id, {
              description: nodeData.description || node.description,
              confidence: Math.max(node.confidence ?? 0.8, nodeData.confidence),
              sourceEntryId: entry.id,
            });

            savedNodes.push(node);
            await storage.createKnowledgeExtraction({
              userId: DEMO_USER_ID,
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
              const relationship = await storage.createKnowledgeRelationship({
                userId: DEMO_USER_ID,
                fromNodeId: fromNode.id,
                toNodeId: toNode.id,
                type: relData.type,
                strength: relData.strength,
                confidence: relData.confidence,
                evidence: relData.evidence
              });
              totalRelationships++;

              await storage.createKnowledgeExtraction({
                userId: DEMO_USER_ID,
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

      res.json({
        message: "Demo knowledge graph sync completed",
        processedEntries: unprocessedEntries.length,
        totalNodes,
        totalRelationships,
        totalEntries: allEntries.length
      });
    } catch (error) {
      console.error("Error in demo knowledge sync:", error);
      res.status(500).json({ error: "Failed to sync demo knowledge graph" });
    }
  });

  // Incremental knowledge extraction (only unprocessed entries)
  app.post("/api/extract-knowledge/incremental", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      // Restrict AI features for demo users
      if (isDemoUser(req)) {
        return res.status(403).json({ 
          error: "Knowledge extraction is disabled for demo accounts. Please register for full access." 
        });
      }

      // Get all entries and already processed entries
      const [allEntries, allExtractions] = await Promise.all([
        storage.getJournalEntries(req.user!.id, 100),
        storage.getAllKnowledgeExtractions(req.user!.id)
      ]);

      const processedEntryIds = Array.from(new Set(allExtractions.map(e => e.entryId)));

      // Find unprocessed entries
      const unprocessedEntries = allEntries.filter(entry => 
        !processedEntryIds.includes(entry.id)
      );

      if (unprocessedEntries.length === 0) {
        return res.json({
          message: "All entries have been processed",
          processedEntries: 0,
          totalNodes: 0,
          totalRelationships: 0
        });
      }

      let totalNodes = 0;
      let totalRelationships = 0;

      for (const entry of unprocessedEntries) {
        try {
          const existingNodes = await storage.getKnowledgeNodes(req.user!.id);
          const extracted = await knowledgeExtractor.extractFromJournalEntry(entry, existingNodes);

          const savedNodes = [];
          for (const nodeData of extracted.nodes) {
            const node = await storage.findOrCreateKnowledgeNode(
              req.user!.id,
              nodeData.type,
              nodeData.label
            );

            // Update node with source entry information
            await storage.updateKnowledgeNode(node.id, {
              description: nodeData.description || node.description,
              confidence: Math.max(node.confidence ?? 0.8, nodeData.confidence),
              sourceEntryId: entry.id, // Link to source entry
              reinforcementCount: (node.reinforcementCount || 1) + 1
            });

            savedNodes.push(node);
            await storage.createKnowledgeExtraction({
              userId: req.user!.id,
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
              const relationship = await storage.createKnowledgeRelationship({
                userId: req.user!.id,
                fromNodeId: fromNode.id,
                toNodeId: toNode.id,
                type: relData.type,
                strength: relData.strength,
                confidence: relData.confidence,
                evidence: relData.evidence
              });
              totalRelationships++;

              await storage.createKnowledgeExtraction({
                userId: req.user!.id,
                entryId: entry.id,
                relationshipId: relationship.id,
                extractedText: relData.evidence,
                extractionType: "relationship_creation",
                confidence: relData.confidence
              });
            }
          }
        } catch (error) {
          console.error(`Error extracting from entry ${entry.id}:`, error);
        }
      }

      res.json({
        message: "Incremental extraction complete",
        processedEntries: unprocessedEntries.length,
        totalNodes,
        totalRelationships
      });
    } catch (error) {
      console.error("Error in incremental extraction:", error);
      res.status(500).json({ error: "Failed to perform incremental extraction" });
    }
  });

  // Extract knowledge from existing entries (manual trigger)
  app.post("/api/extract-knowledge", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      // Restrict AI features for demo users
      if (isDemoUser(req)) {
        return res.status(403).json({ 
          error: "Knowledge extraction is disabled for demo accounts. Please register for full access." 
        });
      }

      const { entryId } = req.body;
      
      if (entryId) {
        // Extract from specific entry
        const entry = await storage.getJournalEntry(entryId);
        if (!entry) {
          return res.status(404).json({ error: "Journal entry not found" });
        }

        const existingNodes = await storage.getKnowledgeNodes(req.user!.id);
        const extracted = await knowledgeExtractor.extractFromJournalEntry(entry, existingNodes);
        
        // Save extracted nodes and relationships
        const savedNodes = [];
        const savedRelationships = [];

        for (const nodeData of extracted.nodes) {
          const node = await storage.findOrCreateKnowledgeNode(
            req.user!.id,
            nodeData.type,
            nodeData.label
          );

          // Update node with new information if confidence is higher
          if (nodeData.confidence > (node.confidence || 0)) {
            await storage.updateKnowledgeNode(node.id, {
              description: nodeData.description,
              confidence: nodeData.confidence,
              metadata: nodeData.metadata ? JSON.stringify(nodeData.metadata) : undefined
            });
          }

          savedNodes.push(node);

          // Track extraction
          await storage.createKnowledgeExtraction({
            userId: req.user!.id,
            entryId: entry.id,
            nodeId: node.id,
            extractedText: nodeData.extractedText,
            extractionType: "node_creation",
            confidence: nodeData.confidence
          });
        }

        // Create relationships
        for (const relData of extracted.relationships) {
          const fromNode = savedNodes.find(n => n.label === relData.fromNodeLabel);
          const toNode = savedNodes.find(n => n.label === relData.toNodeLabel);

          if (fromNode && toNode) {
            const relationship = await storage.createKnowledgeRelationship({
              userId: req.user!.id,
              fromNodeId: fromNode.id,
              toNodeId: toNode.id,
              type: relData.type,
              strength: relData.strength,
              confidence: relData.confidence,
              evidence: relData.evidence
            });

            savedRelationships.push(relationship);

            // Track extraction
            await storage.createKnowledgeExtraction({
              userId: req.user!.id,
              entryId: entry.id,
              relationshipId: relationship.id,
              extractedText: relData.evidence,
              extractionType: "relationship_creation",
              confidence: relData.confidence
            });
          }
        }

        res.json({
          nodes: savedNodes,
          relationships: savedRelationships,
          entryId: entry.id
        });

      } else {
        // Extract from all entries (batch processing)
        const entries = await storage.getJournalEntries(req.user!.id, 100);
        let totalNodes = 0;
        let totalRelationships = 0;

        for (const entry of entries) {
          try {
            const existingNodes = await storage.getKnowledgeNodes(req.user!.id);
            const extracted = await knowledgeExtractor.extractFromJournalEntry(entry, existingNodes);
            
            for (const nodeData of extracted.nodes) {
              const node = await storage.findOrCreateKnowledgeNode(
                req.user!.id,
                nodeData.type,
                nodeData.label
              );
              totalNodes++;

              await storage.createKnowledgeExtraction({
                userId: req.user!.id,
                entryId: entry.id,
                nodeId: node.id,
                extractedText: nodeData.extractedText,
                extractionType: "node_creation",
                confidence: nodeData.confidence
              });
            }

            for (const relData of extracted.relationships) {
              const fromNode = await storage.findOrCreateKnowledgeNode(
                req.user!.id,
                relData.fromNodeLabel.split(':')[0] || 'CONTEXT',
                relData.fromNodeLabel
              );
              const toNode = await storage.findOrCreateKnowledgeNode(
                req.user!.id,
                relData.toNodeLabel.split(':')[0] || 'CONTEXT',
                relData.toNodeLabel
              );

              const relationship = await storage.createKnowledgeRelationship({
                userId: req.user!.id,
                fromNodeId: fromNode.id,
                toNodeId: toNode.id,
                type: relData.type,
                strength: relData.strength,
                confidence: relData.confidence,
                evidence: relData.evidence
              });
              totalRelationships++;
            }
          } catch (error) {
            console.error(`Error extracting from entry ${entry.id}:`, error);
          }
        }

        res.json({
          message: "Knowledge extraction complete",
          totalNodes,
          totalRelationships,
          processedEntries: entries.length
        });
      }
    } catch (error) {
      console.error("Error extracting knowledge:", error);
      res.status(500).json({ error: "Failed to extract knowledge" });
    }
  });

  // Get personal insights based on knowledge graph (NO CACHING - user-specific data)
  app.get("/api/personal-insights", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      // CRITICAL: No caching for user-specific data to prevent cross-user data leakage
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
      
      const [nodes, relationships] = await Promise.all([
        storage.getKnowledgeNodes(req.user!.id),
        storage.getKnowledgeRelationships(req.user!.id)
      ]);
      
      if (nodes.length === 0) {
        return res.json({
          insights: "Start journaling to build your personal knowledge graph and get insights about yourself.",
          nodeCount: 0,
          relationshipCount: 0
        });
      }

      // For demo users, return pre-generated insights based on their authentic knowledge graph
      if (isDemoUser(req)) {
        const user = await storage.getUser(req.user!.id);
        const preGeneratedInsights = user?.personalInsights || 
          "Your knowledge graph contains authentic AI-extracted patterns. Complete registration to unlock live AI insights generation.";
        
        return res.json({
          insights: preGeneratedInsights,
          nodeCount: nodes.length,
          relationshipCount: relationships.length,
          topNodeTypes: Object.entries(
            nodes.reduce((acc, node) => {
              acc[node.type] = (acc[node.type] || 0) + 1;
              return acc;
            }, {} as Record<string, number>)
          ).sort(([,a], [,b]) => b - a).slice(0, 3)
        });
      }

      // For regular users, generate live insights based on their authentic knowledge graph
      const insights = await knowledgeExtractor.generatePersonalInsights(nodes, relationships);
      
      res.json({
        insights,
        nodeCount: nodes.length,
        relationshipCount: relationships.length,
        topNodeTypes: Object.entries(
          nodes.reduce((acc, node) => {
            acc[node.type] = (acc[node.type] || 0) + 1;
            return acc;
          }, {} as Record<string, number>)
        ).sort(([,a], [,b]) => b - a).slice(0, 3) // Limit to top 3 for performance
      });
    } catch (error) {
      console.error("Error generating personal insights:", error);
      res.status(500).json({ 
        error: "Failed to generate personal insights",
        insights: "Unable to generate insights at this time. Please try again later."
      });
    }
  });

  // Onboarding API routes
  
  // Save onboarding data
  app.post("/api/onboarding", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.user!.id;
      
      const updates = {
        name: req.body.name,
        pronouns: req.body.pronouns,
        dateOfBirth: req.body.birthday,
        relationship: req.body.relationship,
        currentFocus: req.body.currentFocus,
        focusReason: req.body.focusReason,
        challenges: req.body.challenges,
        coreValue: req.body.coreValue,
        journalingHabit: req.body.journalingHabit,
        currentMood: req.body.currentMood,
        onboardingCompleted: true
      };

      const updatedUser = await storage.updateUser(userId, updates);
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Create a meaningful first journal entry from onboarding responses
      const journalContent = `Hi Manan, I just completed my onboarding and wanted to share what's on my mind right now.

The thing I'm most focused on is ${req.body.currentFocus}. This matters so much to me because ${req.body.focusReason}. 

Some of the challenges I'm facing include ${req.body.challenges}. But I'm guided by values like ${req.body.coreValue}, which help me stay grounded.

My current relationship status is ${req.body.relationship}, and I'm feeling ${req.body.currentMood} right now. When it comes to journaling, ${req.body.journalingHabit}.

I'm excited to work with you, Manan, as my AI coach and to see how my thoughts and patterns evolve over time. I'm ready to start this journey of self-reflection and growth.`;

      // Create the journal entry
      const firstEntry = await storage.createJournalEntry({
        userId: userId,
        content: journalContent,
        title: "My Journey Begins - Onboarding Reflections",
        timestamp: new Date()
      });

      // Only extract knowledge for non-demo users to avoid AI costs
      let knowledgeExtracted = false;
      if (!isDemoUser(req)) {
        try {
          // Extract knowledge from the onboarding entry
          const existingNodes = await storage.getKnowledgeNodes(userId);
          const extracted = await knowledgeExtractor.extractFromJournalEntry(firstEntry, existingNodes);

          // Save nodes
          const savedNodes = [];
          for (const nodeData of extracted.nodes) {
            const node = await storage.findOrCreateKnowledgeNode(
              userId,
              nodeData.type,
              nodeData.label
            );

            // Update node with extracted information
            await storage.updateKnowledgeNode(node.id, {
              description: nodeData.description || node.description,
              confidence: Math.max(node.confidence ?? 0.8, nodeData.confidence),
              sourceEntryId: firstEntry.id,
            });

            savedNodes.push(node);
            
            // Track extraction
            await storage.createKnowledgeExtraction({
              userId: userId,
              entryId: firstEntry.id,
              nodeId: node.id,
              extractedText: nodeData.extractedText,
              extractionType: "node_creation",
              confidence: nodeData.confidence
            });
          }

          // Save relationships
          for (const relData of extracted.relationships) {
            const fromNode = savedNodes.find(n => n.label === relData.fromNodeLabel);
            const toNode = savedNodes.find(n => n.label === relData.toNodeLabel);

            if (fromNode && toNode) {
              const relationship = await storage.createKnowledgeRelationship({
                userId: userId,
                fromNodeId: fromNode.id,
                toNodeId: toNode.id,
                type: relData.type,
                strength: relData.strength,
                confidence: relData.confidence,
                evidence: relData.evidence
              });

              // Track extraction
              await storage.createKnowledgeExtraction({
                userId: userId,
                entryId: firstEntry.id,
                relationshipId: relationship.id,
                extractedText: relData.evidence,
                extractionType: "relationship_creation",
                confidence: relData.confidence
              });
            }
          }

          knowledgeExtracted = true;
          console.log(`Created onboarding journal entry and extracted ${extracted.nodes.length} nodes, ${extracted.relationships.length} relationships for user ${userId}`);
        } catch (error) {
          console.error("Failed to extract knowledge from onboarding entry:", error);
          // Don't fail the whole onboarding if knowledge extraction fails
        }
      }

      res.json({ 
        success: true, 
        message: "Onboarding completed successfully", 
        journalEntryCreated: true,
        knowledgeExtracted: knowledgeExtracted,
        entryId: firstEntry.id
      });
    } catch (error) {
      console.error("Error saving onboarding data:", error);
      res.status(500).json({ error: "Failed to save onboarding data" });
    }
  });

  // Profile API routes

  // Get user profile
  app.get("/api/profile", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const user = await storage.getUser(req.user!.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Return user profile without password
      const { password, ...profile } = user;
      res.json(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  // Update user profile
  app.patch("/api/profile", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const allowedFields = ['name', 'profilePicture', 'dateOfBirth', 'sex', 'relationship', 'location'];
      const updateData: Record<string, any> = {};
      
      // Only allow specific profile fields to be updated
      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          updateData[field] = req.body[field];
        }
      }

      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({ error: "No valid fields to update" });
      }

      const updatedUser = await storage.updateUser(req.user!.id, updateData);
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Return updated profile without password
      const { password, ...profile } = updatedUser;
      res.json(profile);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // Reset onboarding data (for test accounts)
  app.post("/api/auth/reset-onboarding", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.user!.id;
      const userEmail = req.user!.email;
      
      // Only allow reset for test accounts
      if (!userEmail || !userEmail.includes('test@') && !userEmail.includes('@test')) {
        return res.status(403).json({ error: "Onboarding reset only allowed for test accounts" });
      }
      
      // Get all journal entries
      const allEntries = await storage.getJournalEntries(userId, 1000);
      
      let deletedCount = 0;
      let cleanedKnowledgeCount = 0;
      
      // Delete all journal entries and associated knowledge data
      for (const entry of allEntries) {
        try {
          // Clean up associated knowledge graph data first
          await storage.cleanupKnowledgeForDeletedEntry(entry.id);
          cleanedKnowledgeCount++;
          
          // Delete the journal entry
          await storage.deleteJournalEntry(entry.id);
          deletedCount++;
        } catch (error) {
          console.error(`Failed to delete entry ${entry.id}:`, error);
        }
      }
      
      // Also clean up any remaining knowledge nodes/relationships for this user
      try {
        const allNodes = await storage.getKnowledgeNodes(userId);
        for (const node of allNodes) {
          await storage.deleteKnowledgeNode(node.id);
        }
        
        const allRelationships = await storage.getKnowledgeRelationships(userId);
        for (const rel of allRelationships) {
          await storage.deleteKnowledgeRelationship(rel.id);
        }
        
        // Clear all knowledge extractions
        await storage.clearKnowledgeExtractions(userId);
        
        // Reset onboarding completion flag
        await storage.updateUser(userId, { onboardingCompleted: false });
      } catch (error) {
        console.error("Error cleaning up remaining knowledge data:", error);
      }
      
      console.log(`Reset onboarding for user ${userId}: deleted ${deletedCount} entries, cleaned ${cleanedKnowledgeCount} knowledge associations`);
      
      res.json({ 
        message: "Onboarding data reset successfully",
        deletedEntries: deletedCount,
        cleanedKnowledgeAssociations: cleanedKnowledgeCount
      });
    } catch (error) {
      console.error("Error resetting onboarding data:", error);
      res.status(500).json({ error: "Failed to reset onboarding data" });
    }
  });

  // Delete user account
  app.delete("/api/auth/delete-account", authenticateUser, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.user!.id;
      
      // Delete all user data (cascading delete should handle related data)
      await storage.deleteUser(userId);
      
      // Clear session cookie
      res.clearCookie("sessionToken");
      
      res.json({ message: "Account deleted successfully" });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ error: "Failed to delete account" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

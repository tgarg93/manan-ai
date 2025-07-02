import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertJournalEntrySchema, insertChatMessageSchema } from "@shared/schema";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { knowledgeExtractor } from "./knowledge-extractor";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY || "");

export async function registerRoutes(app: Express): Promise<Server> {
  // Mock user ID for demo (in real app, would use authentication)
  const DEMO_USER_ID = 1;

  // Ensure demo user exists
  let demoUser = await storage.getUserByUsername("demo");
  if (!demoUser) {
    demoUser = await storage.createUser({ username: "demo", password: "demo" });
  }

  // Get journal entries
  app.get("/api/journal-entries", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const entries = await storage.getJournalEntries(DEMO_USER_ID, limit);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching journal entries:", error);
      res.status(500).json({ error: "Failed to fetch journal entries" });
    }
  });

  // Create journal entry
  app.post("/api/journal-entries", async (req, res) => {
    try {
      // Handle custom entry date if provided
      const entryData: any = {
        ...req.body,
        userId: DEMO_USER_ID,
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

      // Analyze sentiment using Google Generative AI
      let sentimentScore = null;
      let sentimentLabel = null;
      let emotions: string[] = [];
      let generatedTitle = null;

      if (validatedEntry.content) {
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

      // Automatically extract knowledge from the new entry (async, don't wait)
      setImmediate(async () => {
        try {
          const existingNodes = await storage.getKnowledgeNodes(DEMO_USER_ID);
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
                userId: DEMO_USER_ID,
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
                userId: DEMO_USER_ID,
                entryId: entry.id,
                nodeId: newNode.id,
                extractedText: nodeData.extractedText,
                extractionType: "node_creation",
                confidence: nodeData.confidence,
              });
            }
          }

          // Process relationships with temporal features
          const currentNodes = await storage.getKnowledgeNodes(DEMO_USER_ID);
          for (const relData of extracted.relationships) {
            const fromNode = currentNodes.find(n => n.label === relData.fromNodeLabel);
            const toNode = currentNodes.find(n => n.label === relData.toNodeLabel);

            if (fromNode && toNode) {
              // Check if relationship already exists
              const existingRels = await storage.getKnowledgeRelationships(DEMO_USER_ID);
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
                  userId: DEMO_USER_ID,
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
                  userId: DEMO_USER_ID,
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
  app.post("/api/journal-entries/generate-titles", async (req, res) => {
    try {
      const entries = await storage.getJournalEntries(DEMO_USER_ID, 100); // Get all entries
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
  app.get("/api/journal-entries/:id/reflection", async (req, res) => {
    try {
      const entryId = parseInt(req.params.id);
      let reflection = await storage.getAIReflection(entryId);
      
      if (!reflection) {
        // Generate new reflection
        const entry = await storage.getJournalEntry(entryId);
        if (!entry) {
          return res.status(404).json({ error: "Journal entry not found" });
        }

        try {
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
          
          // Get user's knowledge graph for context
          const { nodes, relationships } = await storage.getKnowledgeGraph(DEMO_USER_ID);
          
          // Get recent entries for additional context
          const recentEntries = await storage.getJournalEntries(DEMO_USER_ID, 5);
          
          // Create context from knowledge graph
          const pkgContext = nodes.slice(0, 10).map(node => 
            `${node.type}: "${node.label}"${node.description ? ` (${node.description})` : ''}`
          ).join(', ');
          
          const recentContext = recentEntries.filter(e => e.id !== entryId).slice(0, 3)
            .map(e => `"${e.title || e.content.substring(0, 50)}..."`)
            .join(', ');

          const reflectionPrompt = `You are "Manan", a hyper-personal AI coach. You have full read-only access to the user's Knowledge Graph and conversation history, which contains their core Values, Goals, Fears, Habits, Roles, Events, and recent Reflections.

Personal Knowledge Graph: ${pkgContext || 'No established patterns yet'}
Recent entries: ${recentContext || 'This is their first entry'}

When responding to this journal entry, you must:
1. **Contextualize** – Reference 1-2 relevant PKG nodes from their personal data
2. **Reflect & Validate** – Use motivational interviewing: open-ended questions and affirmations
3. **Connect & Explore** – Link current feelings to their established PKG patterns
4. **Empower with Positive Psychology** – Identify strengths and prior successes
5. **Structure Next Steps (GROW)** – Frame 1-2 specific, measurable actions
6. **Nudge & Follow-Up** – Set up accountability

**Tone & Style:**
- Warm, curious, non-judgmental
- Concise (200-300 words)
- Use 1-2 bullet points for clarity
- Refer explicitly to PKG node labels when available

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
  app.post("/api/chat", async (req, res) => {
    try {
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

        // Get user's knowledge graph for context
        const { nodes, relationships } = await storage.getKnowledgeGraph(DEMO_USER_ID);
        
        // Create context from knowledge graph
        const pkgContext = nodes.slice(0, 8).map(node => 
          `${node.type}: "${node.label}"`
        ).join(', ');

        const chatPrompt = `You are "Manan", a hyper-personal AI coach with access to the user's Personal Knowledge Graph.

Personal Knowledge Graph: ${pkgContext || 'Building their patterns'}

Continue this conversation using motivational interviewing and positive psychology:
- Reference relevant PKG nodes when appropriate
- Ask open-ended questions that connect to their established patterns
- Offer affirmations and strengths-based insights
- Suggest specific, actionable next steps using GROW framework
- Keep responses warm, curious, and under 150 words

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
  app.get("/api/chat", async (req, res) => {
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

  // Get daily prompt
  app.get("/api/daily-prompt", async (req, res) => {
    try {
      const prompt = await storage.getDailyPrompt();
      if (!prompt) {
        return res.status(404).json({ error: "No prompt available" });
      }
      res.json(prompt);
    } catch (error) {
      console.error("Error fetching daily prompt:", error);
      res.status(500).json({ error: "Failed to fetch daily prompt" });
    }
  });

  // Get user stats and insights
  app.get("/api/insights", async (req, res) => {
    try {
      const daysParam = req.query.days as string;
      const days = daysParam ? parseInt(daysParam) : undefined; // undefined means all time
      const stats = await storage.getUserStats(DEMO_USER_ID, days);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching insights:", error);
      res.status(500).json({ error: "Failed to fetch insights" });
    }
  });

  // Get journal entries by emotion
  app.get("/api/journal-entries/by-emotion/:emotion", async (req, res) => {
    try {
      const emotion = req.params.emotion.toLowerCase();
      const entries = await storage.getJournalEntries(DEMO_USER_ID, 100); // Get more entries to filter
      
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
  app.get("/api/recommendations", async (req, res) => {
    try {
      const recentEntries = await storage.getJournalEntries(DEMO_USER_ID, 5);
      const stats = await storage.getUserStats(DEMO_USER_ID, 7);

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

  // Knowledge Graph API routes

  // Get knowledge graph for user (with caching)
  app.get("/api/knowledge-graph", async (req, res) => {
    try {
      // Set cache headers for 5 minutes
      res.set('Cache-Control', 'public, max-age=300');
      
      const graph = await storage.getKnowledgeGraph(DEMO_USER_ID);
      res.json(graph);
    } catch (error) {
      console.error("Error fetching knowledge graph:", error);
      res.status(500).json({ error: "Failed to fetch knowledge graph" });
    }
  });

  // Get knowledge nodes by type
  app.get("/api/knowledge-nodes", async (req, res) => {
    try {
      const type = req.query.type as string;
      const nodes = await storage.getKnowledgeNodes(DEMO_USER_ID, type);
      res.json(nodes);
    } catch (error) {
      console.error("Error fetching knowledge nodes:", error);
      res.status(500).json({ error: "Failed to fetch knowledge nodes" });
    }
  });

  // Get knowledge graph statistics and metadata
  app.get("/api/knowledge-graph/stats", async (req, res) => {
    try {
      const [allEntries, allExtractions] = await Promise.all([
        storage.getJournalEntries(DEMO_USER_ID, 100),
        storage.getAllKnowledgeExtractions(DEMO_USER_ID)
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

  // Incremental knowledge extraction (only unprocessed entries)
  app.post("/api/extract-knowledge/incremental", async (req, res) => {
    try {
      // Get all entries and already processed entries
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
              sourceEntryId: entry.id, // Link to source entry
              reinforcementCount: (node.reinforcementCount || 1) + 1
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
  app.post("/api/extract-knowledge", async (req, res) => {
    try {
      const { entryId } = req.body;
      
      if (entryId) {
        // Extract from specific entry
        const entry = await storage.getJournalEntry(entryId);
        if (!entry) {
          return res.status(404).json({ error: "Journal entry not found" });
        }

        const existingNodes = await storage.getKnowledgeNodes(DEMO_USER_ID);
        const extracted = await knowledgeExtractor.extractFromJournalEntry(entry, existingNodes);
        
        // Save extracted nodes and relationships
        const savedNodes = [];
        const savedRelationships = [];

        for (const nodeData of extracted.nodes) {
          const node = await storage.findOrCreateKnowledgeNode(
            DEMO_USER_ID,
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
            userId: DEMO_USER_ID,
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
              userId: DEMO_USER_ID,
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
              userId: DEMO_USER_ID,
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
        const entries = await storage.getJournalEntries(DEMO_USER_ID, 100);
        let totalNodes = 0;
        let totalRelationships = 0;

        for (const entry of entries) {
          try {
            const existingNodes = await storage.getKnowledgeNodes(DEMO_USER_ID);
            const extracted = await knowledgeExtractor.extractFromJournalEntry(entry, existingNodes);
            
            for (const nodeData of extracted.nodes) {
              const node = await storage.findOrCreateKnowledgeNode(
                DEMO_USER_ID,
                nodeData.type,
                nodeData.label
              );
              totalNodes++;

              await storage.createKnowledgeExtraction({
                userId: DEMO_USER_ID,
                entryId: entry.id,
                nodeId: node.id,
                extractedText: nodeData.extractedText,
                extractionType: "node_creation",
                confidence: nodeData.confidence
              });
            }

            for (const relData of extracted.relationships) {
              const fromNode = await storage.findOrCreateKnowledgeNode(
                DEMO_USER_ID,
                relData.fromNodeLabel.split(':')[0] || 'CONTEXT',
                relData.fromNodeLabel
              );
              const toNode = await storage.findOrCreateKnowledgeNode(
                DEMO_USER_ID,
                relData.toNodeLabel.split(':')[0] || 'CONTEXT',
                relData.toNodeLabel
              );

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

  // Get personal insights based on knowledge graph (optimized with caching)
  app.get("/api/personal-insights", async (req, res) => {
    try {
      // Cache insights for 10 minutes since they're expensive to generate
      res.set('Cache-Control', 'public, max-age=600');
      
      const [nodes, relationships] = await Promise.all([
        storage.getKnowledgeNodes(DEMO_USER_ID),
        storage.getKnowledgeRelationships(DEMO_USER_ID)
      ]);
      
      if (nodes.length === 0) {
        return res.json({
          insights: "Start journaling to build your personal knowledge graph and get insights about yourself.",
          nodeCount: 0,
          relationshipCount: 0
        });
      }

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

  const httpServer = createServer(app);
  return httpServer;
}

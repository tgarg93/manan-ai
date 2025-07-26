import { pgTable, text, serial, integer, boolean, timestamp, real, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").unique(),
  password: text("password").notNull(),
  profilePicture: text("profile_picture"),
  name: text("name"),
  pronouns: text("pronouns"),
  dateOfBirth: text("date_of_birth"),
  sex: text("sex"),
  relationship: text("relationship"),
  location: text("location"),
  currentFocus: text("current_focus"),
  focusReason: text("focus_reason"),
  challenges: text("challenges"),
  coreValue: text("core_value"),
  journalingHabit: text("journaling_habit"),
  currentMood: text("current_mood"),
  onboardingCompleted: boolean("onboarding_completed").default(false),
  personalInsights: text("personal_insights"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const journalEntries = pgTable("journal_entries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title"),
  content: text("content").notNull(),
  transcription: text("transcription"),
  sentimentScore: real("sentiment_score"),
  sentimentLabel: text("sentiment_label"),
  emotions: text("emotions").array(),
  audioData: text("audio_data"), // Base64 encoded audio blob
  audioMimeType: text("audio_mime_type"), // e.g., "audio/webm", "audio/mp4"
  audioDuration: real("audio_duration"), // Duration in seconds
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const aiReflections = pgTable("ai_reflections", {
  id: serial("id").primaryKey(),
  entryId: integer("entry_id").notNull(),
  reflection: text("reflection").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  entryId: integer("entry_id"),
  isUser: boolean("is_user").notNull(),
  message: text("message").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const dailyPrompts = pgTable("daily_prompts", {
  id: serial("id").primaryKey(),
  prompt: text("prompt").notNull(),
  category: text("category"),
  isActive: boolean("is_active").default(true),
});

// Knowledge Graph Schema
export const knowledgeNodes = pgTable("knowledge_nodes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: text("type").notNull(), // value, goal, fear, desire, habit, role, event, feeling, person, context
  label: text("label").notNull(),
  description: text("description"),
  confidence: real("confidence").default(0.8), // AI confidence in this node (0-1)
  isExplicit: boolean("is_explicit").default(false), // user-created vs AI-inferred
  metadata: text("metadata"), // JSON string for additional properties
  sourceEntryId: integer("source_entry_id"), // Original journal entry that created this node
  reinforcementCount: integer("reinforcement_count").default(1), // How many times this has been reinforced
  lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(), // When this was last mentioned/reinforced
  firstSeenAt: timestamp("first_seen_at").defaultNow().notNull(), // When this was first discovered
  decayFactor: real("decay_factor").default(1.0), // Temporal decay factor (1.0 = no decay, 0.0 = completely faded)
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const knowledgeRelationships = pgTable("knowledge_relationships", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  fromNodeId: integer("from_node_id").notNull(),
  toNodeId: integer("to_node_id").notNull(),
  type: text("type").notNull(), // supports, conflicts_with, linked_to, derived_from, triggered_by, evolved_from, associated_with
  strength: real("strength").default(0.5), // relationship strength (0-1)
  confidence: real("confidence").default(0.8), // AI confidence in this relationship
  evidence: text("evidence"), // source journal entry or explicit user input
  sourceEntryId: integer("source_entry_id"), // Journal entry that created this relationship
  reinforcementCount: integer("reinforcement_count").default(1), // How many times this relationship has been observed
  lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(), // When this relationship was last observed
  firstSeenAt: timestamp("first_seen_at").defaultNow().notNull(), // When this relationship was first discovered
  temporalWeight: real("temporal_weight").default(1.0), // Temporal importance weight (decays over time)
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const knowledgeExtractions = pgTable("knowledge_extractions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  entryId: integer("entry_id").notNull(),
  nodeId: integer("node_id"),
  relationshipId: integer("relationship_id"),
  extractedText: text("extracted_text"), // the specific text that led to this extraction
  extractionType: text("extraction_type").notNull(), // node_creation, relationship_creation, node_update
  confidence: real("confidence").default(0.8),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Letters & Notes entries
export const notesEntries = pgTable("notes_entries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  fileData: text("file_data"), // base64 encoded file data
  fileName: text("file_name"), // original file name
  fileMimeType: text("file_mime_type"), // MIME type of uploaded file
  fileSize: integer("file_size"), // file size in bytes
  sentimentScore: real("sentiment_score"),
  sentimentLabel: text("sentiment_label"),
  emotions: text("emotions"), // JSON array of detected emotions
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// User sessions for authentication
export const userSessions = pgTable("user_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  sessionToken: text("session_token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
  name: true,
});

export const insertJournalEntrySchema = createInsertSchema(journalEntries).pick({
  userId: true,
  title: true,
  content: true,
  transcription: true,
  sentimentScore: true,
  sentimentLabel: true,
  emotions: true,
  audioData: true,
  audioMimeType: true,
  audioDuration: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).pick({
  entryId: true,
  isUser: true,
  message: true,
});

export const insertKnowledgeNodeSchema = createInsertSchema(knowledgeNodes).pick({
  userId: true,
  type: true,
  label: true,
  description: true,
  confidence: true,
  isExplicit: true,
  metadata: true,
  sourceEntryId: true,
});

export const insertKnowledgeRelationshipSchema = createInsertSchema(knowledgeRelationships).pick({
  userId: true,
  fromNodeId: true,
  toNodeId: true,
  type: true,
  strength: true,
  confidence: true,
  evidence: true,
  sourceEntryId: true,
});

export const insertNotesEntrySchema = createInsertSchema(notesEntries).pick({
  userId: true,
  title: true,
  content: true,
  fileData: true,
  fileName: true,
  fileMimeType: true,
  fileSize: true,
});

export const insertKnowledgeExtractionSchema = createInsertSchema(knowledgeExtractions).pick({
  userId: true,
  entryId: true,
  nodeId: true,
  relationshipId: true,
  extractedText: true,
  extractionType: true,
  confidence: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type JournalEntry = typeof journalEntries.$inferSelect;
export type InsertJournalEntry = z.infer<typeof insertJournalEntrySchema>;
export type AIReflection = typeof aiReflections.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type DailyPrompt = typeof dailyPrompts.$inferSelect;
export type KnowledgeNode = typeof knowledgeNodes.$inferSelect;
export type InsertKnowledgeNode = z.infer<typeof insertKnowledgeNodeSchema>;
export type KnowledgeRelationship = typeof knowledgeRelationships.$inferSelect;
export type InsertKnowledgeRelationship = z.infer<typeof insertKnowledgeRelationshipSchema>;
export type KnowledgeExtraction = typeof knowledgeExtractions.$inferSelect;
export type InsertKnowledgeExtraction = z.infer<typeof insertKnowledgeExtractionSchema>;
export type UserSession = typeof userSessions.$inferSelect;
export type InsertNotesEntry = z.infer<typeof insertNotesEntrySchema>;
export type NotesEntry = typeof notesEntries.$inferSelect;
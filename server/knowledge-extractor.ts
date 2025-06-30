import { GoogleGenAI } from "@google/genai";
import type { KnowledgeNode, KnowledgeRelationship, JournalEntry } from "@shared/schema";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ExtractedKnowledge {
  nodes: Array<{
    type: string;
    label: string;
    description?: string;
    confidence: number;
    extractedText: string;
    metadata?: Record<string, any>;
  }>;
  relationships: Array<{
    fromNodeLabel: string;
    toNodeLabel: string;
    type: string;
    strength: number;
    confidence: number;
    evidence: string;
  }>;
}

export class KnowledgeExtractor {
  async extractFromJournalEntry(entry: JournalEntry, existingNodes: KnowledgeNode[] = []): Promise<ExtractedKnowledge> {
    const existingNodeContext = existingNodes.length > 0 
      ? `\n\nExisting nodes for this user:\n${existingNodes.map(n => `- ${n.type}: "${n.label}"`).join('\n')}`
      : '';

    const systemPrompt = `You are a personal knowledge graph extractor. Extract structured knowledge from journal entries to build a comprehensive understanding of the person.

Extract the following types of nodes:
- VALUE: Core principles, beliefs, what matters most
- GOAL: Specific objectives, ambitions with timeframes  
- FEAR: Anxieties, worries, concerns about future/past
- DESIRE: Wants, aspirations not yet firm commitments
- HABIT: Repeated behaviors, routines, patterns
- ROLE: Identities, how they see themselves
- EVENT: Significant occurrences, milestones, experiences
- FEELING: Emotional states, moods tied to this entry
- PERSON: Important people mentioned
- CONTEXT: Situational factors, environments, triggers

Extract relationships between nodes:
- supports: Node A helps achieve/reinforces Node B
- conflicts_with: Node A undermines or opposes Node B  
- linked_to: General association between nodes
- derived_from: Node A emerges from Node B
- triggered_by: Node A is activated/caused by Node B
- evolved_from: Node A is a development of Node B
- associated_with: Node A is connected to Node B

Focus on:
1. What the person values most deeply
2. What they're trying to achieve or avoid
3. Patterns in their thinking and behavior
4. Relationships between different aspects of their life
5. Emotional patterns and triggers

Be conservative - only extract clear, well-supported insights. Provide confidence scores (0.1-1.0).${existingNodeContext}

Respond in JSON format:
{
  "nodes": [
    {
      "type": "VALUE|GOAL|FEAR|DESIRE|HABIT|ROLE|EVENT|FEELING|PERSON|CONTEXT",
      "label": "Short descriptive label",
      "description": "Detailed explanation",
      "confidence": 0.8,
      "extractedText": "The specific text that led to this extraction",
      "metadata": {}
    }
  ],
  "relationships": [
    {
      "fromNodeLabel": "Label of source node",
      "toNodeLabel": "Label of target node", 
      "type": "supports|conflicts_with|linked_to|derived_from|triggered_by|evolved_from|associated_with",
      "strength": 0.7,
      "confidence": 0.8,
      "evidence": "Text evidence for this relationship"
    }
  ]
}`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
        },
        contents: `Journal Entry (${entry.timestamp?.toDateString()}):
Title: ${entry.title || 'Untitled'}
Content: ${entry.content}

${entry.emotions?.length ? `Detected emotions: ${entry.emotions.join(', ')}` : ''}
${entry.sentimentScore ? `Sentiment score: ${entry.sentimentScore}/10` : ''}`,
      });

      const rawJson = response.text;
      if (!rawJson) {
        throw new Error("Empty response from model");
      }

      const extractedData = JSON.parse(rawJson) as ExtractedKnowledge;
      
      // Validate and clean the extracted data
      return this.validateAndCleanExtraction(extractedData);
      
    } catch (error) {
      console.error(`Failed to extract knowledge from entry ${entry.id}:`, error);
      return { nodes: [], relationships: [] };
    }
  }

  private validateAndCleanExtraction(data: ExtractedKnowledge): ExtractedKnowledge {
    const validNodeTypes = ['VALUE', 'GOAL', 'FEAR', 'DESIRE', 'HABIT', 'ROLE', 'EVENT', 'FEELING', 'PERSON', 'CONTEXT'];
    const validRelationshipTypes = ['supports', 'conflicts_with', 'linked_to', 'derived_from', 'triggered_by', 'evolved_from', 'associated_with'];

    // Filter and validate nodes
    const validNodes = data.nodes.filter(node => {
      return validNodeTypes.includes(node.type.toUpperCase()) &&
             node.label &&
             node.label.trim().length > 0 &&
             node.confidence >= 0.1 &&
             node.confidence <= 1.0;
    }).map(node => ({
      ...node,
      type: node.type.toUpperCase(),
      label: node.label.trim(),
      confidence: Math.max(0.1, Math.min(1.0, node.confidence))
    }));

    // Filter and validate relationships
    const nodeLabels = new Set(validNodes.map(n => n.label));
    const validRelationships = data.relationships.filter(rel => {
      return validRelationshipTypes.includes(rel.type) &&
             nodeLabels.has(rel.fromNodeLabel) &&
             nodeLabels.has(rel.toNodeLabel) &&
             rel.fromNodeLabel !== rel.toNodeLabel &&
             rel.strength >= 0.1 &&
             rel.strength <= 1.0 &&
             rel.confidence >= 0.1 &&
             rel.confidence <= 1.0;
    }).map(rel => ({
      ...rel,
      strength: Math.max(0.1, Math.min(1.0, rel.strength)),
      confidence: Math.max(0.1, Math.min(1.0, rel.confidence))
    }));

    return {
      nodes: validNodes,
      relationships: validRelationships
    };
  }

  async generatePersonalInsights(nodes: KnowledgeNode[], relationships: KnowledgeRelationship[]): Promise<string> {
    const nodesByType = nodes.reduce((acc, node) => {
      if (!acc[node.type]) acc[node.type] = [];
      acc[node.type].push(node);
      return acc;
    }, {} as Record<string, KnowledgeNode[]>);

    const systemPrompt = `You are a personal AI coach analyzing someone's knowledge graph. Provide thoughtful, personalized insights about their patterns, growth opportunities, and potential conflicts.

Focus on:
1. Key themes and patterns across their values, goals, and behaviors
2. Potential conflicts or tensions in their aspirations
3. Strengths and growth opportunities 
4. Suggestions for better alignment between values and actions

Be supportive, specific, and actionable. Avoid generic advice.`;

    const context = `Knowledge Graph Summary:
${Object.entries(nodesByType).map(([type, typeNodes]) => 
  `${type}S: ${typeNodes.map(n => n.label).join(', ')}`
).join('\n')}

Key Relationships:
${relationships.slice(0, 10).map(r => 
  `"${r.fromNodeId}" ${r.type} "${r.toNodeId}" (strength: ${r.strength})`
).join('\n')}`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        config: {
          systemInstruction: systemPrompt,
        },
        contents: context,
      });

      return response.text || "Unable to generate insights at this time.";
    } catch (error) {
      console.error("Failed to generate personal insights:", error);
      return "Unable to generate insights at this time.";
    }
  }
}

export const knowledgeExtractor = new KnowledgeExtractor();
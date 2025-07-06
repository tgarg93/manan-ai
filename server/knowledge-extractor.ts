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
    // Use faster model for better performance
    const existingNodeContext = existingNodes.slice(0, 20).length > 0 
      ? `\n\nRecent nodes: ${existingNodes.slice(0, 20).map(n => `${n.type}: "${n.label}"`).join(', ')}`
      : '';

    const systemPrompt = `Extract key insights from this journal entry. Be concise and focus on the most important elements.

Extract nodes (max 5 per entry):
- VALUE: Core beliefs/principles
- GOAL: Specific objectives  
- FEAR: Anxieties/worries
- DESIRE: Wants/aspirations
- HABIT: Behaviors/patterns
- ROLE: Identity/roles
- FEELING: Key emotions

Extract relationships (max 3 per entry):
- supports, conflicts_with, linked_to, derived_from, triggered_by

Respond in compact JSON:
{"nodes": [{"type": "VALUE", "label": "Independence", "description": "Brief desc", "confidence": 0.8, "extractedText": "source text"}], "relationships": [{"fromNodeLabel": "Fear of failure", "toNodeLabel": "Goal: Start company", "type": "conflicts_with", "strength": 0.7, "confidence": 0.8, "evidence": "source text"}]}`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash", // Use faster model
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
        },
        contents: `Entry: ${entry.content}${existingNodeContext}`,
      });

      const rawJson = response.text;
      if (!rawJson) {
        return { nodes: [], relationships: [] };
      }

      const extractedData = JSON.parse(rawJson) as ExtractedKnowledge;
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
    if (nodes.length === 0) {
      return "No insights available yet. Start journaling to build your personal knowledge graph!";
    }

    // Limit to top patterns for faster processing
    const topNodes = nodes
      .sort((a, b) => (b.reinforcementCount || 0) - (a.reinforcementCount || 0))
      .slice(0, 8);

    // Create node ID to label mapping for relationships
    const nodeMap = new Map(nodes.map(n => [n.id, n.label]));
    
    const strongRels = relationships
      .filter(r => (r.strength || 0) > 0.6)
      .slice(0, 4)
      .map(r => ({
        ...r,
        fromLabel: nodeMap.get(r.fromNodeId) || 'Unknown',
        toLabel: nodeMap.get(r.toNodeId) || 'Unknown'
      }));

    const prompt = `You have ${nodes.length} knowledge nodes and ${relationships.length} relationships in your knowledge graph. Analyze these key patterns and provide 3-4 concise insights:

Top Patterns: ${topNodes.map(n => `${n.type}: "${n.label}"`).join(', ')}

Key Relationships: ${strongRels.map(r => `"${r.fromLabel}" ${r.type} "${r.toLabel}"`).join(', ')}

Focus on personality patterns, goal alignment, and growth opportunities. Be personal and actionable. Use the exact numbers provided (${nodes.length} nodes, ${relationships.length} relationships) if you reference your knowledge graph size.`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash", // Use faster model
        contents: prompt,
      });

      return response.text || "Unable to generate insights at this time.";
    } catch (error) {
      console.error("Failed to generate personal insights:", error);
      return "Unable to generate insights at this time.";
    }
  }
}

export const knowledgeExtractor = new KnowledgeExtractor();
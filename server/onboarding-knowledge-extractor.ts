import { GoogleGenerativeAI } from "@google/generative-ai";

interface OnboardingKnowledgeNode {
  type: 'GOAL' | 'FEAR' | 'VALUE' | 'HABIT' | 'FEELING' | 'ROLE' | 'DESIRE';
  label: string;
  description: string;
  confidence: number;
  source: string;
}

interface OnboardingKnowledgeRelationship {
  fromNode: string;
  toNode: string;
  type: 'supports' | 'conflicts_with' | 'linked_to' | 'derived_from' | 'triggered_by';
  strength: number;
  confidence: number;
  description: string;
}

interface OnboardingKnowledgeGraph {
  nodes: OnboardingKnowledgeNode[];
  relationships: OnboardingKnowledgeRelationship[];
  summary: string;
  insights: string[];
}

interface OnboardingData {
  name?: string;
  pronouns?: string;
  birthday?: string;
  relationship?: string;
  currentFocus?: string;
  focusReason?: string;
  challenges?: string;
  goalSuccess?: string;
  coreValue?: string;
  journalingHabit?: string;
  currentMood?: string;
}

export class OnboardingKnowledgeExtractor {
  private genAI: GoogleGenerativeAI;

  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY || "");
  }

  async extractFromSection(
    sectionName: string, 
    sectionData: OnboardingData, 
    existingGraph: OnboardingKnowledgeGraph | null
  ): Promise<OnboardingKnowledgeGraph> {
    try {
      const model = this.genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const prompt = this.buildExtractionPrompt(sectionName, sectionData, existingGraph);
      
      const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "object",
            properties: {
              nodes: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    type: { type: "string", enum: ["GOAL", "FEAR", "VALUE", "HABIT", "FEELING", "ROLE", "DESIRE"] },
                    label: { type: "string" },
                    description: { type: "string" },
                    confidence: { type: "number" },
                    source: { type: "string" }
                  },
                  required: ["type", "label", "description", "confidence", "source"]
                }
              },
              relationships: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    fromNode: { type: "string" },
                    toNode: { type: "string" },
                    type: { type: "string", enum: ["supports", "conflicts_with", "linked_to", "derived_from", "triggered_by"] },
                    strength: { type: "number" },
                    confidence: { type: "number" },
                    description: { type: "string" }
                  },
                  required: ["fromNode", "toNode", "type", "strength", "confidence", "description"]
                }
              },
              summary: { type: "string" },
              insights: {
                type: "array",
                items: { type: "string" }
              }
            },
            required: ["nodes", "relationships", "summary", "insights"]
          }
        }
      });

      const response = await result.response;
      const jsonText = response.text();
      
      if (!jsonText) {
        throw new Error("Empty response from AI");
      }

      const extractedData = JSON.parse(jsonText) as OnboardingKnowledgeGraph;
      
      // Merge with existing graph if provided
      if (existingGraph) {
        return this.mergeKnowledgeGraphs(existingGraph, extractedData);
      }

      return extractedData;
    } catch (error) {
      console.error("Failed to extract onboarding knowledge:", error);
      // Return empty graph on error
      return {
        nodes: [],
        relationships: [],
        summary: "Knowledge extraction temporarily unavailable.",
        insights: []
      };
    }
  }

  private buildExtractionPrompt(
    sectionName: string, 
    sectionData: OnboardingData, 
    existingGraph: OnboardingKnowledgeGraph | null
  ): string {
    const dataText = Object.entries(sectionData)
      .filter(([_, value]) => value && value.trim())
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');

    const existingContext = existingGraph 
      ? `\n\nEXISTING KNOWLEDGE GRAPH:\nNodes: ${existingGraph.nodes.map(n => `${n.label} (${n.type})`).join(', ')}\nRelationships: ${existingGraph.relationships.map(r => `${r.fromNode} ${r.type} ${r.toNode}`).join(', ')}`
      : '';

    return `You are a personal AI coach analyzing onboarding responses to build a comprehensive knowledge graph about the user.

SECTION: ${sectionName}
USER RESPONSES:
${dataText}${existingContext}

Extract structured knowledge from these responses and create/update the user's personal knowledge graph:

INSTRUCTIONS:
1. NODES: Identify key concepts that represent the user's:
   - GOAL: Things they want to achieve or work toward
   - FEAR: Things they're afraid of or want to avoid
   - VALUE: Core principles that guide their decisions
   - HABIT: Current behaviors or routines they have
   - FEELING: Current emotional states or dominant feelings
   - ROLE: Important roles they play in life (parent, professional, etc.)
   - DESIRE: Deep wants or aspirations beyond specific goals

2. RELATIONSHIPS: Connect nodes with meaningful relationships:
   - supports: One concept strengthens or enables another
   - conflicts_with: Concepts that are in tension or opposition
   - linked_to: General connection or association
   - derived_from: One concept originates from another
   - triggered_by: One concept causes or activates another

3. Create 2-4 nodes maximum per section
4. Only reference existing nodes in relationships if they're highly relevant
5. Use confidence scores 0.6-0.9 (0.9 = very confident, 0.6 = somewhat confident)
6. Make labels concise (1-4 words) and descriptions clear but brief
7. Generate 2-3 actionable insights based on the extracted knowledge

Focus on the most meaningful and actionable insights that would help an AI coach understand and support this user.`;
  }

  private mergeKnowledgeGraphs(
    existing: OnboardingKnowledgeGraph, 
    newGraph: OnboardingKnowledgeGraph
  ): OnboardingKnowledgeGraph {
    // Merge nodes, avoiding duplicates by label
    const existingNodeLabels = new Set(existing.nodes.map(n => n.label.toLowerCase()));
    const newNodes = newGraph.nodes.filter(n => !existingNodeLabels.has(n.label.toLowerCase()));
    
    // Merge relationships, avoiding duplicates
    const existingRelKeys = new Set(existing.relationships.map(r => `${r.fromNode}:${r.type}:${r.toNode}`));
    const newRelationships = newGraph.relationships.filter(r => 
      !existingRelKeys.has(`${r.fromNode}:${r.type}:${r.toNode}`)
    );

    return {
      nodes: [...existing.nodes, ...newNodes],
      relationships: [...existing.relationships, ...newRelationships],
      summary: newGraph.summary,
      insights: [...existing.insights, ...newGraph.insights].slice(-6) // Keep latest 6 insights
    };
  }
}
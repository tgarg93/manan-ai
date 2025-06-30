import { storage } from "./storage";

export class TemporalDecayService {
  private decayInterval: NodeJS.Timeout | null = null;
  
  // Start the decay service (runs every hour)
  start() {
    if (this.decayInterval) return;
    
    console.log("Starting temporal decay service...");
    this.decayInterval = setInterval(() => {
      this.updateTemporalDecay().catch(error => 
        console.error("Error in temporal decay update:", error)
      );
    }, 60 * 60 * 1000); // Run every hour
    
    // Run once immediately
    this.updateTemporalDecay().catch(error => 
      console.error("Error in initial temporal decay update:", error)
    );
  }
  
  stop() {
    if (this.decayInterval) {
      clearInterval(this.decayInterval);
      this.decayInterval = null;
      console.log("Temporal decay service stopped");
    }
  }
  
  private async updateTemporalDecay() {
    try {
      const users = await storage.getAllUsers(); // We'll need to add this method
      
      for (const user of users) {
        await this.updateUserNodeDecay(user.id);
        await this.updateUserRelationshipDecay(user.id);
      }
      
      console.log(`Temporal decay updated for ${users.length} users`);
    } catch (error) {
      console.error("Failed to update temporal decay:", error);
    }
  }
  
  private async updateUserNodeDecay(userId: number) {
    const nodes = await storage.getKnowledgeNodes(userId);
    const now = new Date();
    
    for (const node of nodes) {
      const daysSinceLastSeen = Math.floor(
        (now.getTime() - new Date(node.lastSeenAt).getTime()) / (1000 * 60 * 60 * 24)
      );
      
      // Decay formula: exponential decay based on days since last seen
      // Decay factor decreases by 5% per day after 7 days of no reinforcement
      let newDecayFactor = node.decayFactor || 1.0;
      
      if (daysSinceLastSeen > 7) {
        const decayDays = daysSinceLastSeen - 7;
        newDecayFactor = Math.max(0.1, node.decayFactor! * Math.pow(0.95, decayDays));
      }
      
      // Only update if decay factor has changed significantly
      if (Math.abs(newDecayFactor - (node.decayFactor || 1.0)) > 0.01) {
        await storage.updateKnowledgeNode(node.id, {
          decayFactor: newDecayFactor
        });
      }
    }
  }
  
  private async updateUserRelationshipDecay(userId: number) {
    const relationships = await storage.getKnowledgeRelationships(userId);
    const now = new Date();
    
    for (const rel of relationships) {
      const daysSinceLastSeen = Math.floor(
        (now.getTime() - new Date(rel.lastSeenAt).getTime()) / (1000 * 60 * 60 * 24)
      );
      
      // Relationships decay slower than nodes (3% per day after 14 days)
      let newTemporalWeight = rel.temporalWeight || 1.0;
      
      if (daysSinceLastSeen > 14) {
        const decayDays = daysSinceLastSeen - 14;
        newTemporalWeight = Math.max(0.1, rel.temporalWeight! * Math.pow(0.97, decayDays));
      }
      
      // Only update if temporal weight has changed significantly
      if (Math.abs(newTemporalWeight - (rel.temporalWeight || 1.0)) > 0.01) {
        await storage.updateKnowledgeRelationship(rel.id, {
          temporalWeight: newTemporalWeight
        });
      }
    }
  }
  
  // Calculate effective strength of a node considering temporal decay
  static getEffectiveNodeStrength(node: any): number {
    const baseConfidence = node.confidence || 0.8;
    const decayFactor = node.decayFactor || 1.0;
    const reinforcementBonus = Math.min(0.3, (node.reinforcementCount || 1) * 0.05);
    
    return Math.min(1.0, baseConfidence * decayFactor + reinforcementBonus);
  }
  
  // Calculate effective strength of a relationship considering temporal decay
  static getEffectiveRelationshipStrength(relationship: any): number {
    const baseStrength = relationship.strength || 0.5;
    const temporalWeight = relationship.temporalWeight || 1.0;
    const reinforcementBonus = Math.min(0.3, (relationship.reinforcementCount || 1) * 0.03);
    
    return Math.min(1.0, baseStrength * temporalWeight + reinforcementBonus);
  }
}

export const temporalDecayService = new TemporalDecayService();
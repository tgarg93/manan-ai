import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { JournalEntry } from "@shared/schema";

interface JournalEditorProps {
  initialContent?: string;
  onEntryCreated?: (entryId: number) => void;
}

export default function JournalEditor({ initialContent = "", onEntryCreated }: JournalEditorProps) {
  const [content, setContent] = useState(initialContent);
  const [wordCount, setWordCount] = useState(0);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    setContent(initialContent);
  }, [initialContent]);

  useEffect(() => {
    const words = content.trim().split(/\s+/).filter(word => word.length > 0);
    setWordCount(words.length);
  }, [content]);

  const saveEntryMutation = useMutation({
    mutationFn: async (entryContent: string) => {
      const response = await apiRequest("POST", "/api/journal-entries", {
        content: entryContent,
      });
      return response.json() as Promise<JournalEntry>;
    },
    onSuccess: (entry) => {
      setLastSaved(new Date());
      onEntryCreated?.(entry.id);
      toast({
        title: "Entry Saved",
        description: "Your journal entry has been saved successfully.",
      });
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ["/api/journal-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/insights"] });
    },
    onError: (error) => {
      toast({
        title: "Save Failed",
        description: "Failed to save your entry. Please try again.",
        variant: "destructive",
      });
      console.error("Error saving entry:", error);
    },
  });

  const getReflectionMutation = useMutation({
    mutationFn: async (entryId: number) => {
      const response = await apiRequest("GET", `/api/journal-entries/${entryId}/reflection`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "AI Reflection Generated",
        description: "Check the AI reflection section below for insights.",
      });
    },
    onError: (error) => {
      toast({
        title: "Reflection Failed",
        description: "Failed to generate AI reflection. Please try again.",
        variant: "destructive",
      });
      console.error("Error generating reflection:", error);
    },
  });

  const handleSaveEntry = () => {
    if (!content.trim()) {
      toast({
        title: "Empty Entry",
        description: "Please write something before saving.",
        variant: "destructive",
      });
      return;
    }

    saveEntryMutation.mutate(content);
  };

  const handleGetReflection = async () => {
    if (!content.trim()) {
      toast({
        title: "No Content",
        description: "Please save an entry first before getting AI reflection.",
        variant: "destructive",
      });
      return;
    }

    // First save the entry if it hasn't been saved
    if (!lastSaved) {
      try {
        const entry = await saveEntryMutation.mutateAsync(content);
        getReflectionMutation.mutate(entry.id);
      } catch (error) {
        // Error handling is done in the mutation
      }
    } else {
      // Entry already saved, just get reflection
      // For simplicity, we'll get the latest entry
      toast({
        title: "Getting Reflection",
        description: "Please save the entry first to get AI reflection.",
      });
    }
  };

  const formatLastSaved = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "Saved just now";
    if (diffMins === 1) return "Saved 1 minute ago";
    return `Saved ${diffMins} minutes ago`;
  };

  return (
    <Card className="rounded-2xl shadow-sm border-neutral-100">
      <CardContent className="p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-neutral-800 mb-2">Journal Entry</h3>
          <p className="text-neutral-500 text-sm">Edit your transcribed thoughts or write directly</p>
        </div>
        
        <div className="mb-4">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Today I felt..."
            className="w-full h-40 p-4 border border-neutral-200 rounded-xl resize-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
          />
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4 text-sm text-neutral-500">
            <span>{wordCount} words</span>
            {lastSaved && <span>{formatLastSaved(lastSaved)}</span>}
          </div>
          <div className="flex space-x-2">
            <Button
              onClick={handleSaveEntry}
              disabled={saveEntryMutation.isPending}
              className="px-4 py-2 bg-secondary text-white rounded-lg font-medium hover:bg-secondary/90 transition-colors"
            >
              {saveEntryMutation.isPending ? "Saving..." : "Save Entry"}
            </Button>
            <Button
              onClick={handleGetReflection}
              disabled={getReflectionMutation.isPending}
              className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors"
            >
              {getReflectionMutation.isPending ? "Generating..." : "Get AI Reflection"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

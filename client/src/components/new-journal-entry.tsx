import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { X, Calendar as CalendarIcon, Send, ArrowLeft } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface NewJournalEntryProps {
  onClose: () => void;
  onEntryCreated?: (entryId: number) => void;
}

export default function NewJournalEntry({ onClose, onEntryCreated }: NewJournalEntryProps) {
  const [content, setContent] = useState("");
  const [entryDate, setEntryDate] = useState<Date>(new Date());
  const [title, setTitle] = useState("");
  const [showSuccessView, setShowSuccessView] = useState(false);
  const [createdEntryId, setCreatedEntryId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createEntryMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/journal-entries", {
        content,
        title: title || undefined,
        timestamp: entryDate.toISOString(),
      });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/journal-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/insights"] });
      
      setCreatedEntryId(data.id);
      setShowSuccessView(true);
      
      if (onEntryCreated && data.id) {
        onEntryCreated(data.id);
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create journal entry. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      toast({
        title: "Content required",
        description: "Please write something in your journal entry.",
        variant: "destructive",
      });
      return;
    }
    createEntryMutation.mutate();
  };

  if (showSuccessView) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-xl font-semibold text-green-600">Entry Created!</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-center text-muted-foreground">
              Your journal entry has been saved successfully.
            </p>
            <div className="flex flex-col space-y-2">
              <Button 
                onClick={onClose}
                className="w-full flex items-center space-x-2"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Journals</span>
              </Button>
              <Button 
                variant="outline"
                onClick={() => {
                  if (createdEntryId) {
                    window.location.href = `/journal/conversation/${createdEntryId}`;
                  }
                }}
                className="w-full"
              >
                View Conversation
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-xl font-semibold">New Journal Entry</CardTitle>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Entry Date */}
            <div className="space-y-2">
              <Label className="flex items-center space-x-2">
                <CalendarIcon className="h-4 w-4" />
                <span>Entry Date</span>
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !entryDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {entryDate ? format(entryDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={entryDate}
                    onSelect={(date) => date && setEntryDate(date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Optional Title */}
            <div className="space-y-2">
              <Label htmlFor="entry-title">Title (optional)</Label>
              <Input
                id="entry-title"
                placeholder="Give your entry a title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Journal Content */}
            <div className="space-y-2">
              <Label htmlFor="entry-content">What's on your mind?</Label>
              <Textarea
                id="entry-content"
                placeholder="Write about your thoughts, feelings, experiences..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="min-h-[200px] resize-none"
                autoFocus
              />
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                disabled={createEntryMutation.isPending}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createEntryMutation.isPending || !content.trim()}
                className="flex items-center space-x-2"
              >
                {createEntryMutation.isPending ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{createEntryMutation.isPending ? "Creating..." : "Create Entry"}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
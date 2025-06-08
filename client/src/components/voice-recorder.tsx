import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, Pause, Square, Play, Check, X, Edit3 } from "lucide-react";
import { useSpeechRecognition } from "@/lib/speech-api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { JournalEntry } from "@shared/schema";

interface VoiceRecorderProps {
  onTranscription: (text: string) => void;
  onEntryCreated?: (entryId: number) => void;
}

export default function VoiceRecorder({ onTranscription, onEntryCreated }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showFullTranscript, setShowFullTranscript] = useState(false);
  const [editableText, setEditableText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout>();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const {
    isSupported,
    transcript,
    startListening,
    stopListening,
    resetTranscript
  } = useSpeechRecognition();

  useEffect(() => {
    if (transcript) {
      onTranscription(transcript);
      // Auto-scroll the live transcription to the right
      if (scrollContainerRef.current && isRecording) {
        scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth;
      }
    }
  }, [transcript, onTranscription, isRecording]);

  const saveEntryMutation = useMutation({
    mutationFn: async (entryContent: string) => {
      const response = await apiRequest("POST", "/api/journal-entries", {
        content: entryContent,
      });
      return response.json() as Promise<JournalEntry>;
    },
    onSuccess: (entry) => {
      onEntryCreated?.(entry.id);
      toast({
        title: "Entry Saved",
        description: "Your journal entry has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/journal-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/insights"] });
      // Reset state
      setShowFullTranscript(false);
      setEditableText("");
      setIsEditing(false);
      resetTranscript();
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

  const handleStartRecording = async () => {
    if (!isSupported) {
      alert("Speech recognition is not supported in your browser");
      return;
    }

    resetTranscript();
    setIsRecording(true);
    setIsPaused(false);
    setRecordingTime(0);
    setShowFullTranscript(false);
    setEditableText("");
    setIsEditing(false);
    
    intervalRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);

    startListening();
  };

  const handlePauseRecording = () => {
    setIsPaused(true);
    stopListening();
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
  };

  const handleResumeRecording = () => {
    setIsPaused(false);
    startListening();
    
    intervalRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    setIsPaused(false);
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    stopListening();
    
    // Show full transcript for confirmation
    if (transcript.trim()) {
      setShowFullTranscript(true);
      setEditableText(transcript);
    }
  };

  const handleSaveEntry = () => {
    const textToSave = isEditing ? editableText : transcript;
    if (!textToSave.trim()) {
      toast({
        title: "Empty Entry",
        description: "Please add some content before saving.",
        variant: "destructive",
      });
      return;
    }
    saveEntryMutation.mutate(textToSave);
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditableText(transcript);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditableText(transcript);
  };

  const handleDiscard = () => {
    setShowFullTranscript(false);
    setEditableText("");
    setIsEditing(false);
    resetTranscript();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Split transcript into words for horizontal scrolling effect
  const words = transcript.split(' ').filter(word => word.length > 0);
  const displayWords = words.slice(-12); // Show last 12 words

  return (
    <div className="w-full">
      {/* Main Recording Button */}
      <div className="text-center mb-8">
        <div 
          className={`w-24 h-24 mx-auto bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center relative cursor-pointer transition-all duration-300 ${
            isRecording && !isPaused ? 'animate-pulse scale-110 shadow-2xl shadow-primary/30' : 'hover:scale-105 shadow-lg'
          }`}
          onClick={!isRecording ? handleStartRecording : undefined}
        >
          <Mic className="text-white text-3xl" />
          {isRecording && !isPaused && (
            <>
              <div className="absolute inset-0 rounded-full border-2 border-primary/30 animate-ping"></div>
              <div className="absolute inset-0 rounded-full border-2 border-primary/20 animate-ping" style={{ animationDelay: '0.2s' }}></div>
            </>
          )}
        </div>
      </div>

      {/* Live Transcription - Single Row with Horizontal Scroll */}
      {isRecording && (
        <div className="mb-8">
          <div 
            ref={scrollContainerRef}
            className="overflow-x-auto scrollbar-hide whitespace-nowrap px-4 py-3 bg-muted/30 rounded-lg border"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <div className="inline-flex space-x-2">
              {displayWords.length > 0 ? (
                displayWords.map((word, index) => (
                  <span 
                    key={index} 
                    className="text-foreground/80 text-lg animate-in fade-in duration-200"
                  >
                    {word}
                  </span>
                ))
              ) : (
                <span className="text-muted-foreground text-lg italic">
                  Start speaking...
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Recording Status */}
      {isRecording && (
        <div className="mb-6 flex items-center justify-center space-x-3 text-muted-foreground">
          <div className={`w-2 h-2 rounded-full ${isPaused ? 'bg-accent' : 'bg-destructive animate-pulse'}`}></div>
          <span className="text-sm">{isPaused ? 'Paused' : 'Recording'}: {formatTime(recordingTime)}</span>
        </div>
      )}

      {/* Control Buttons */}
      {isRecording && (
        <div className="flex justify-center space-x-3 mb-8">
          {!isPaused ? (
            <Button 
              onClick={handlePauseRecording}
              variant="outline"
              size="sm"
              className="flex items-center space-x-2"
            >
              <Pause className="h-4 w-4" />
              <span>Pause</span>
            </Button>
          ) : (
            <Button 
              onClick={handleResumeRecording}
              size="sm"
              className="flex items-center space-x-2"
            >
              <Play className="h-4 w-4" />
              <span>Resume</span>
            </Button>
          )}
          
          <Button 
            onClick={handleStopRecording}
            variant="destructive"
            size="sm"
            className="flex items-center space-x-2"
          >
            <Square className="h-4 w-4" />
            <span>Stop</span>
          </Button>
        </div>
      )}

      {/* Full Transcript Confirmation */}
      {showFullTranscript && (
        <div className="space-y-4">
          <div className="text-center">
            <h3 className="text-lg font-medium text-foreground mb-4">Review your entry</h3>
          </div>
          
          {isEditing ? (
            <Textarea
              value={editableText}
              onChange={(e) => setEditableText(e.target.value)}
              className="w-full min-h-[120px] p-4 bg-muted/50 border-muted-foreground/20 focus:border-primary resize-none"
              placeholder="Edit your thoughts..."
            />
          ) : (
            <div className="p-4 bg-muted/30 rounded-lg border border-muted-foreground/20">
              <p className="text-foreground/90 leading-relaxed whitespace-pre-wrap">
                {transcript}
              </p>
            </div>
          )}

          <div className="flex justify-center space-x-3">
            {!isEditing ? (
              <>
                <Button
                  onClick={handleEdit}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Edit3 className="h-4 w-4" />
                  <span>Edit</span>
                </Button>
                <Button
                  onClick={handleSaveEntry}
                  disabled={saveEntryMutation.isPending}
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Check className="h-4 w-4" />
                  <span>{saveEntryMutation.isPending ? 'Saving...' : 'Save'}</span>
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={handleCancelEdit}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <X className="h-4 w-4" />
                  <span>Cancel</span>
                </Button>
                <Button
                  onClick={handleSaveEntry}
                  disabled={saveEntryMutation.isPending}
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Check className="h-4 w-4" />
                  <span>{saveEntryMutation.isPending ? 'Saving...' : 'Save'}</span>
                </Button>
              </>
            )}
            <Button
              onClick={handleDiscard}
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
            >
              Discard
            </Button>
          </div>
        </div>
      )}

      {!isSupported && (
        <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 text-center">
          <p className="text-sm text-muted-foreground">
            Voice recording is not supported in your browser.
          </p>
        </div>
      )}
    </div>
  );
}

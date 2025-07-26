import { useState, useRef, useEffect } from "react";
import NavigationHeader from "@/components/navigation-header";
import AIReflectionChat from "@/components/ai-reflection-chat";
import DailyPrompt from "@/components/daily-prompt";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, ArrowUp, Square, Play, Pause } from "lucide-react";
import { useWhisperSpeech } from "@/lib/whisper-speech";
import { useSpeechRecognition } from "@/lib/speech-api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Journal() {
  const [currentEntry, setCurrentEntry] = useState("");
  const [currentEntryId, setCurrentEntryId] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const intervalRef = useRef<NodeJS.Timeout>();
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    isSupported: isWhisperSupported,
    isRecording: isWhisperRecording,
    transcript: whisperTranscript,
    startRecording: startWhisperRecording,
    stopRecording: stopWhisperRecording,
    clearTranscript: clearWhisperTranscript,
    isProcessing,
    error: whisperError
  } = useWhisperSpeech();

  const {
    isSupported: isBrowserSupported,
    isListening: isBrowserListening,
    transcript: browserTranscript,
    startListening: startBrowserListening,
    stopListening: stopBrowserListening,
    resetTranscript: resetBrowserTranscript
  } = useSpeechRecognition();

  // Use fallback when Whisper fails
  const isSupported = isWhisperSupported || isBrowserSupported;
  const transcript = browserTranscript || whisperTranscript; // Show browser transcript immediately
  const isRecordingAny = isWhisperRecording || isBrowserListening;

  // Update current entry when any transcript changes
  useEffect(() => {
    if (transcript) {
      setCurrentEntry(transcript);
    }
  }, [transcript]);

  // Show live transcription from browser while recording
  useEffect(() => {
    if (isBrowserListening && browserTranscript) {
      setCurrentEntry(browserTranscript);
    }
  }, [browserTranscript, isBrowserListening]);

  // Show error toast only for critical failures
  useEffect(() => {
    if (whisperError && !isBrowserSupported) {
      toast({
        title: "Voice recording error", 
        description: "Voice recognition is not available. Please type your entry.",
        variant: "destructive",
      });
    } else if (whisperError && isBrowserSupported) {
      // Silently fall back to browser recognition - no error toast
      console.log("Falling back to browser speech recognition due to:", whisperError);
    }
  }, [whisperError, isBrowserSupported, toast]);

  // Convert audio blob to base64
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const saveEntryMutation = useMutation({
    mutationFn: async (entryData: { content: string; audioBlob?: Blob }) => {
      let audioData = null;
      let audioMimeType = null;
      let audioDuration = null;

      if (entryData.audioBlob) {
        audioData = await blobToBase64(entryData.audioBlob);
        audioMimeType = entryData.audioBlob.type;
        audioDuration = recordingTime;
      }

      return await apiRequest("/api/journal-entries", {
        method: "POST",
        body: {
          content: entryData.content,
          audioData,
          audioMimeType,
          audioDuration
        }
      });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/journal-entries"] });
      setCurrentEntryId(data.id);
      toast({
        title: "Entry saved",
        description: "Your journal entry has been saved successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error saving entry",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      audioChunksRef.current = [];
      mediaRecorderRef.current = new MediaRecorder(stream);
      
      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };
      
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setIsPaused(false);
      
      // Always start browser recognition first for live transcription
      if (isBrowserSupported) {
        resetBrowserTranscript();
        startBrowserListening();
      }
      
      // Also start Whisper recording for high-quality processing
      if (isWhisperSupported) {
        startWhisperRecording();
      }
      
      // Start recording timer
      setRecordingTime(0);
      intervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      
    } catch (error) {
      console.error("Error starting recording:", error);
      toast({
        title: "Recording Error",
        description: "Unable to access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      
      // Stop both recording systems
      if (isWhisperRecording) {
        stopWhisperRecording();
      }
      if (isBrowserListening) {
        stopBrowserListening();
      }
    }
  };

  const handleSubmit = () => {
    if (!currentEntry.trim()) return;
    
    saveEntryMutation.mutate({ 
      content: currentEntry,
      audioBlob: audioBlob || undefined
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-background">
      <NavigationHeader showBackButton={false} />
      
      {currentEntryId ? (
        // Full-screen chat interface
        <div className="pt-20 pb-4 px-4">
          <div className="h-[calc(100vh-10rem)] max-w-4xl mx-auto w-full">
            <AIReflectionChat entryId={currentEntryId} />
          </div>
        </div>
      ) : (
        // Bolt-style interface
        <div className="pt-20 pb-4 px-4">
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-10rem)]">
            
            {/* Daily Prompt as main heading */}
            <div className="text-center mb-12">
              <DailyPrompt />
            </div>

            {/* Dialog box for entry */}
            <div className="w-full max-w-2xl mb-8">
              <div className="bg-card border border-border rounded-lg p-4 shadow-lg">
                <Textarea
                  value={currentEntry}
                  onChange={(e) => setCurrentEntry(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your journal entry here, or use voice recording..."
                  className="min-h-[120px] resize-none border-0 focus-visible:ring-0 bg-transparent text-base"
                />
                
                {/* Processing indicator */}
                {isProcessing && (
                  <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded text-sm">
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                      <span className="text-blue-700 dark:text-blue-300">Processing your recording...</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between mt-4">
                  {/* Voice recording controls */}
                  <div className="flex items-center gap-2">
                    {!isRecordingAny ? (
                      <Button
                        onClick={startRecording}
                        variant="ghost"
                        size="sm"
                        className="gap-2"
                        disabled={!isSupported}
                      >
                        <Mic className="h-4 w-4" />
                        {isSupported ? "Voice" : "Voice not supported"}
                      </Button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={stopRecording}
                          variant="ghost"
                          size="sm"
                          className="gap-2 text-red-500"
                        >
                          <Square className="h-4 w-4" />
                          Stop ({formatTime(recordingTime)})
                        </Button>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                          <span className="text-sm text-muted-foreground">
                            {isProcessing ? "Processing..." : isBrowserListening ? "Live transcription" : "Recording..."}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Submit button */}
                  <Button
                    onClick={handleSubmit}
                    disabled={!currentEntry.trim() || saveEntryMutation.isPending}
                    size="sm"
                    className="gap-2"
                  >
                    {saveEntryMutation.isPending ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        Saving...
                      </>
                    ) : (
                      <>
                        <ArrowUp className="h-4 w-4" />
                        Save Entry
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
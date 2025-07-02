import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, User, Sparkles, Mic, MicOff } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useSpeechRecognition } from "@/lib/speech-api";
import AudioPlayer from "@/components/audio-player";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage } from "@shared/schema";

interface AIReflectionChatProps {
  entryId: number | null;
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex items-center space-x-2 p-4">
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></div>
        <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
        <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
      </div>
      <span className="text-white/60 text-sm">Manan is thinking...</span>
    </div>
  );
}

// Progressive text display component
function ProgressiveText({ text }: { text: string }) {
  const [displayedText, setDisplayedText] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (currentIndex < text.length) {
      const timer = setTimeout(() => {
        setDisplayedText(prev => prev + text[currentIndex]);
        setCurrentIndex(prev => prev + 1);
      }, 20);
      
      return () => clearTimeout(timer);
    }
  }, [currentIndex, text]);

  useEffect(() => {
    setDisplayedText("");
    setCurrentIndex(0);
  }, [text]);

  return (
    <div className="text-white/90 leading-relaxed prose prose-invert prose-sm max-w-none">
      <ReactMarkdown 
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({children}) => <h2 className="text-lg font-semibold text-white mt-4 mb-2">{children}</h2>,
          h3: ({children}) => <h3 className="text-base font-medium text-white mt-3 mb-1">{children}</h3>,
          p: ({children}) => <p className="mb-3 last:mb-0">{children}</p>,
          ul: ({children}) => <ul className="list-disc list-inside space-y-1 mb-3">{children}</ul>,
          li: ({children}) => <li className="text-white/90">{children}</li>,
          strong: ({children}) => <strong className="font-semibold text-white">{children}</strong>,
          em: ({children}) => <em className="italic text-white/95">{children}</em>,
        }}
      >
        {displayedText}
      </ReactMarkdown>
    </div>
  );
}

// Spiritual bot avatar component
function SpiritualAvatar() {
  return (
    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-700 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg">
      <Sparkles className="text-white h-4 w-4" />
    </div>
  );
}

export default function AIReflectionChat({ entryId }: AIReflectionChatProps) {
  const [message, setMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [liveResponseId, setLiveResponseId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  
  // Voice recording state
  const { 
    isListening, 
    transcript, 
    startListening, 
    stopListening, 
    isSupported 
  } = useSpeechRecognition();

  // Update message input when speech transcript changes
  useEffect(() => {
    if (transcript) {
      setMessage(transcript);
    }
  }, [transcript]);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: [`/api/chat?entryId=${entryId}`],
    enabled: !!entryId,
    refetchOnWindowFocus: false,
  });

  const { data: reflection } = useQuery({
    queryKey: [`/api/journal-entries/${entryId}/reflection`],
    enabled: !!entryId,
    refetchOnWindowFocus: false,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (messageText: string) => {
      setIsTyping(true);
      const response = await apiRequest("POST", "/api/chat", {
        entryId,
        message: messageText,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setMessage("");
      // Set the live response ID to trigger progressive typing for the new AI response
      if (data && data.aiResponse && data.aiResponse.id) {
        setLiveResponseId(data.aiResponse.id);
      }
      setTimeout(() => {
        setIsTyping(false);
        setLiveResponseId(null); // Clear live response after animation
        queryClient.invalidateQueries({ queryKey: [`/api/chat?entryId=${entryId}`] });
      }, 2000);
    },
    onError: () => {
      setIsTyping(false);
      setLiveResponseId(null);
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !sendMessageMutation.isPending) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const toggleVoiceRecording = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  if (!entryId) return null;

  // Use messages directly from API (includes original journal entry + reflection + chat)
  const allMessages = Array.isArray(messages) ? [...messages] : [];
  
  // Add the AI reflection after the original journal entry if it exists and isn't already in messages
  if (reflection && typeof reflection === 'object' && 'reflection' in reflection) {
    const hasReflection = allMessages.some(msg => !msg.isUser && msg.message === (reflection as any).reflection);
    if (!hasReflection) {
      // Insert reflection as the second message (after original journal entry)
      allMessages.splice(1, 0, {
        id: 'reflection',
        isUser: false,
        message: (reflection as any).reflection,
        timestamp: (reflection as any).timestamp || new Date().toISOString()
      });
    }
  }

  return (
    <div className="flex flex-col h-full bg-black/40 backdrop-blur-xl rounded-3xl border border-white/10 overflow-hidden relative z-10">
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="p-6 space-y-6 pt-8">
          {allMessages.map((msg: any, index: number) => (
            <div key={msg.id || index} className={`flex ${msg.isUser ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex max-w-[85%] ${msg.isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                {/* Avatar */}
                <div className={`flex-shrink-0 ${msg.isUser ? 'ml-3' : 'mr-3'}`}>
                  {msg.isUser ? (
                    <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
                      <User className="text-white h-4 w-4" />
                    </div>
                  ) : (
                    <SpiritualAvatar />
                  )}
                </div>
                
                {/* Message */}
                <div
                  className={`rounded-2xl px-4 py-3 ${
                    msg.isUser
                      ? 'bg-purple-600 text-white'
                      : 'bg-white/10 text-white backdrop-blur-sm border border-white/10'
                  }`}
                >
                  {msg.isUser ? (
                    <div className="space-y-3">
                      <div className="text-sm leading-relaxed">{msg.message}</div>
                      {/* Audio player for voice recordings */}
                      {msg.audioData && msg.audioMimeType && (
                        <AudioPlayer
                          audioData={msg.audioData}
                          audioMimeType={msg.audioMimeType}
                          audioDuration={msg.audioDuration || undefined}
                          className="border-white/20 bg-white/5"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="text-sm">
                      {liveResponseId === msg.id ? (
                        <ProgressiveText text={msg.message} />
                      ) : (
                        <div className="text-white/90 leading-relaxed prose prose-invert prose-sm max-w-none">
                          <ReactMarkdown 
                            remarkPlugins={[remarkGfm]}
                            components={{
                              h2: ({children}) => <h2 className="text-lg font-semibold text-white mt-4 mb-2">{children}</h2>,
                              h3: ({children}) => <h3 className="text-base font-medium text-white mt-3 mb-1">{children}</h3>,
                              p: ({children}) => <p className="mb-3 last:mb-0">{children}</p>,
                              ul: ({children}) => <ul className="list-disc list-inside space-y-1 mb-3">{children}</ul>,
                              li: ({children}) => <li className="text-white/90">{children}</li>,
                              strong: ({children}) => <strong className="font-semibold text-white">{children}</strong>,
                              em: ({children}) => <em className="italic text-white/95">{children}</em>,
                            }}
                          >
                            {msg.message}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex max-w-[85%]">
                <div className="flex-shrink-0 mr-3">
                  <SpiritualAvatar />
                </div>
                <div className="bg-white/10 rounded-2xl backdrop-blur-sm border border-white/10">
                  <TypingIndicator />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0 p-6 border-t border-white/10 bg-black/50">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
          <div className="flex-1 relative">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Continue the conversation..."
              className="w-full bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:border-purple-500 pr-12 rounded-xl"
              disabled={sendMessageMutation.isPending}
            />
            {isSupported && (
              <button
                type="button"
                onClick={toggleVoiceRecording}
                className={`absolute right-3 top-1/2 transform -translate-y-1/2 p-2 rounded-lg transition-colors ${
                  isListening 
                    ? 'bg-red-500 text-white' 
                    : 'bg-white/10 text-white/60 hover:text-white hover:bg-white/20'
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            )}
          </div>
          <Button
            type="submit"
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 rounded-xl flex-shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
        {isListening && (
          <div className="mt-2 text-center">
            <span className="text-purple-400 text-sm">🎤 Listening... Speak now</span>
          </div>
        )}
      </div>
    </div>
  );
}
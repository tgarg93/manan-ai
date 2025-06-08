import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, User, Sparkles } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { ChatMessage } from "@shared/schema";

interface AIReflectionChatProps {
  entryId: number | null;
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex items-center space-x-1 p-3">
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></div>
        <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
        <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
      </div>
      <span className="text-white/60 text-sm ml-2">Manan is thinking...</span>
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
      }, 20); // Typing speed
      
      return () => clearTimeout(timer);
    }
  }, [currentIndex, text]);

  useEffect(() => {
    setDisplayedText("");
    setCurrentIndex(0);
  }, [text]);

  return <span className="text-white/90">{displayedText}</span>;
}

// Spiritual bot avatar component
function SpiritualAvatar() {
  return (
    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-700 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg">
      <Sparkles className="text-white h-5 w-5" />
    </div>
  );
}

export default function AIReflectionChat({ entryId }: AIReflectionChatProps) {
  const [message, setMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["/api/chat", entryId],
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
    onSuccess: () => {
      setMessage("");
      setTimeout(() => {
        setIsTyping(false);
        queryClient.invalidateQueries({ queryKey: ["/api/chat", entryId] });
      }, 1000);
    },
    onError: () => {
      setIsTyping(false);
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

  if (!entryId) return null;

  return (
    <div className="w-full bg-black/20 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10 bg-black/30">
        <div className="flex items-center space-x-3">
          <SpiritualAvatar />
          <div>
            <h3 className="text-white font-medium">AI Reflection & Coaching</h3>
            <p className="text-white/60 text-sm">Your mindful companion</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="h-96 overflow-y-auto p-4 space-y-4">
        {/* Initial reflection */}
        {reflection?.reflection && (
          <div className="flex space-x-3">
            <SpiritualAvatar />
            <div className="flex-1 bg-white/10 rounded-2xl p-4 backdrop-blur-sm">
              <ProgressiveText text={reflection.reflection} />
            </div>
          </div>
        )}

        {/* Chat messages */}
        {Array.isArray(messages) && messages.map((msg: ChatMessage) => (
          <div key={msg.id} className={`flex ${msg.isUser ? 'justify-end' : 'space-x-3'}`}>
            {!msg.isUser && <SpiritualAvatar />}
            <div
              className={`max-w-[80%] rounded-2xl p-4 ${
                msg.isUser
                  ? 'bg-purple-600 text-white'
                  : 'bg-white/10 text-white backdrop-blur-sm'
              }`}
            >
              {msg.isUser ? (
                <span>{msg.message}</span>
              ) : (
                <ProgressiveText text={msg.message} />
              )}
            </div>
            {msg.isUser && (
              <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                <User className="text-white h-5 w-5" />
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex space-x-3">
            <SpiritualAvatar />
            <div className="bg-white/10 rounded-2xl backdrop-blur-sm">
              <TypingIndicator />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-white/10 bg-black/30">
        <form onSubmit={handleSendMessage} className="flex space-x-3">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Continue the conversation..."
            className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:border-purple-500"
            disabled={sendMessageMutation.isPending}
          />
          <Button
            type="submit"
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-xl"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
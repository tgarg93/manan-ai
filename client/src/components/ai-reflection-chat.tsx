import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Bot, Send, User } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { ChatMessage } from "@shared/schema";

interface AIReflectionChatProps {
  entryId: number | null;
}

export default function AIReflectionChat({ entryId }: AIReflectionChatProps) {
  const [message, setMessage] = useState("");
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
      const response = await apiRequest("POST", "/api/chat", {
        entryId,
        message: messageText,
      });
      return response.json();
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/chat", entryId] });
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = () => {
    if (!message.trim() || !entryId) return;
    sendMessageMutation.mutate(message);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const displayMessages = [];

  // Add initial reflection if available
  if (reflection && reflection.reflection) {
    displayMessages.push({
      id: `reflection-${reflection.id}`,
      isUser: false,
      message: reflection.reflection,
      timestamp: reflection.timestamp,
    });
  }

  // Add chat messages
  displayMessages.push(...messages);

  if (!entryId) {
    return (
      <Card className="rounded-2xl shadow-sm border-neutral-100">
        <CardContent className="p-6">
          <div className="text-center text-neutral-500">
            <Bot className="h-12 w-12 mx-auto mb-4 text-neutral-300" />
            <p>Save a journal entry to start AI reflection and coaching</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl shadow-sm border-neutral-100">
      <CardContent className="p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-neutral-800 flex items-center space-x-2">
            <Bot className="h-5 w-5 text-primary" />
            <span>AI Reflection & Coaching</span>
          </h3>
        </div>
        
        <div className="space-y-4 mb-4 max-h-64 overflow-y-auto scrollbar-thin">
          {isLoading ? (
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : displayMessages.length === 0 ? (
            <div className="text-center text-neutral-500 py-8">
              <Bot className="h-8 w-8 mx-auto mb-2 text-neutral-300" />
              <p className="text-sm">No reflection available yet. Save your entry to get AI insights.</p>
            </div>
          ) : (
            displayMessages.map((msg, index) => (
              <div
                key={msg.id || index}
                className={`flex space-x-3 ${msg.isUser ? "justify-end" : ""}`}
              >
                {!msg.isUser && (
                  <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot className="text-white text-xs" />
                  </div>
                )}
                <div
                  className={`rounded-2xl p-4 max-w-xs ${
                    msg.isUser
                      ? "bg-primary text-white rounded-tr-sm"
                      : "bg-neutral-50 text-neutral-700 rounded-tl-sm"
                  } flex-1`}
                >
                  <p className="text-sm leading-relaxed">{msg.message}</p>
                </div>
                {msg.isUser && (
                  <div className="w-8 h-8 bg-gradient-to-br from-accent to-orange-400 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="text-white text-xs" />
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="flex space-x-2">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Continue the conversation..."
            className="flex-1 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
            disabled={sendMessageMutation.isPending}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 transition-colors"
            size="icon"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

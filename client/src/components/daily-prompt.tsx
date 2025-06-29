import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Lightbulb } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export default function DailyPrompt() {
  const { data: prompt, isLoading } = useQuery({
    queryKey: ["/api/daily-prompt"],
    refetchOnWindowFocus: false,
  });

  const handleRespondToPrompt = () => {
    // Scroll to journal editor and add prompt as placeholder
    const editor = document.querySelector('#journal-editor textarea') as HTMLTextAreaElement;
    if (editor && prompt) {
      editor.focus();
      if (!editor.value.trim()) {
        editor.value = `Prompt: ${(prompt as any).prompt}\n\nMy response: `;
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    document.querySelector('#journal-editor')?.scrollIntoView({ behavior: 'smooth' });
  };

  if (isLoading) {
    return (
      <Card className="bg-gradient-to-br from-white/5 to-white/10 rounded-2xl border-white/20 backdrop-blur-sm">
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="flex items-center space-x-2 mb-3">
              <div className="w-5 h-5 bg-white/30 rounded"></div>
              <div className="h-4 bg-white/30 rounded w-1/2"></div>
            </div>
            <div className="space-y-2 mb-4">
              <div className="h-3 bg-white/20 rounded"></div>
              <div className="h-3 bg-white/20 rounded w-3/4"></div>
            </div>
            <div className="h-8 bg-white/30 rounded-xl"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!prompt) {
    return (
      <Card className="bg-gradient-to-br from-white/5 to-white/10 rounded-2xl border-white/20 backdrop-blur-sm">
        <CardContent className="p-6">
          <div className="text-center text-white/60">
            <Lightbulb className="h-8 w-8 mx-auto mb-2 text-white/50" />
            <p className="text-sm">No prompt available today</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-white/5 to-white/10 rounded-2xl border-white/20 backdrop-blur-sm">
      <CardContent className="p-6">
        <div className="flex items-center space-x-2 mb-3">
          <Lightbulb className="h-5 w-5 text-yellow-400" />
          <h3 className="text-lg font-semibold text-white">Today's Prompt</h3>
        </div>
        <p className="text-white/80 mb-4 leading-relaxed">{(prompt as any)?.prompt}</p>
        <Button 
          onClick={handleRespondToPrompt}
          className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-medium transition-colors"
        >
          Respond to Prompt
        </Button>
      </CardContent>
    </Card>
  );
}

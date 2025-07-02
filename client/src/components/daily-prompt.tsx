import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Lightbulb } from "lucide-react";

export default function DailyPrompt() {
  const { data: prompt, isLoading } = useQuery({
    queryKey: ["/api/daily-prompt"],
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <div className="text-center animate-pulse">
        <div className="h-12 sm:h-16 md:h-20 bg-white/20 rounded w-3/4 mx-auto"></div>
      </div>
    );
  }

  if (!prompt || !(prompt as any)?.prompt) {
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
    <div className="text-center">
      <p className="text-2xl sm:text-3xl md:text-4xl font-light text-white/90 leading-tight">
        {(prompt as any)?.prompt}
      </p>
    </div>
  );
}

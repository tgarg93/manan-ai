import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, Leaf, Heart, Book, Target } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

const iconMap: Record<string, any> = {
  "fas fa-leaf": Leaf,
  "fas fa-heart": Heart,
  "fas fa-book": Book,
  "fas fa-target": Target,
  "fas fa-edit": Sparkles,
};

export default function AIRecommendations() {
  const { data: recommendations = [], isLoading } = useQuery({
    queryKey: ["/api/recommendations"],
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-5 h-5 bg-white/30 rounded"></div>
              <div className="h-4 bg-white/20 rounded w-1/2"></div>
            </div>
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="p-4 bg-white/10 rounded-xl">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-white/20 rounded-lg"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-white/20 rounded w-1/2"></div>
                      <div className="h-3 bg-white/20 rounded w-3/4"></div>
                      <div className="h-3 bg-white/20 rounded w-1/4"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getIconComponent = (iconClass: string) => {
    return iconMap[iconClass] || Sparkles;
  };

  const getIconBgColor = (index: number) => {
    const colors = ['secondary/20', 'accent/20', 'primary/20', 'neutral-200'];
    return colors[index % colors.length];
  };

  const getIconColor = (index: number) => {
    const colors = ['secondary', 'accent', 'primary', 'neutral-500'];
    return colors[index % colors.length];
  };

  return (
    <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
      <CardContent className="p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Sparkles className="h-5 w-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">AI Recommendations</h3>
        </div>
        
        <div className="space-y-4">
          {(recommendations as any[]).length === 0 ? (
            <div className="text-center text-white/60 py-4">
              <Sparkles className="h-8 w-8 mx-auto mb-2 text-white/30" />
              <p className="text-sm">Create some journal entries to get personalized recommendations</p>
            </div>
          ) : (
            (recommendations as any[]).map((rec: any, index: number) => {
              const IconComponent = getIconComponent(rec.icon);
              
              return (
                <div key={rec.id || index} className="p-4 bg-neutral-50 rounded-xl hover:bg-neutral-100 transition-colors">
                  <div className="flex items-start space-x-3">
                    <div className={`w-8 h-8 bg-${getIconBgColor(index)} rounded-lg flex items-center justify-center flex-shrink-0`}>
                      <IconComponent className={`text-${getIconColor(index)} text-sm`} />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-neutral-800 mb-1">{rec.title}</h4>
                      <p className="text-xs text-neutral-600 mb-2 leading-relaxed">{rec.description}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-primary font-medium hover:text-primary/80 transition-colors p-0 h-auto"
                      >
                        {rec.action}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}

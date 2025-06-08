import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, Download, Target, Heart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function QuickActions() {
  const { toast } = useToast();

  const handleSetReminder = () => {
    // Request notification permission if not already granted
    if ('Notification' in window) {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          toast({
            title: "Reminder Set",
            description: "You'll receive daily journaling reminders at 8 PM.",
          });
          
          // Schedule a test notification (in real app, this would be handled by the service worker)
          setTimeout(() => {
            new Notification('MindfulJournal Reminder', {
              body: 'Take a moment to reflect on your day',
              icon: '/favicon.ico'
            });
          }, 5000);
        } else {
          toast({
            title: "Permission Denied",
            description: "Enable notifications in your browser settings to receive reminders.",
            variant: "destructive",
          });
        }
      });
    } else {
      toast({
        title: "Not Supported",
        description: "Notifications are not supported in your browser.",
        variant: "destructive",
      });
    }
  };

  const handleExportData = () => {
    toast({
      title: "Export Started",
      description: "Your journal data will be downloaded shortly.",
    });
    
    // In a real app, this would fetch all entries and create a downloadable file
    setTimeout(() => {
      const data = {
        exportDate: new Date().toISOString(),
        message: "This is a demo export. In the full app, this would contain your journal entries."
      };
      
      const dataStr = JSON.stringify(data, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `mindful-journal-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 1000);
  };

  const handleViewGoals = () => {
    toast({
      title: "Goals Feature",
      description: "Goal tracking is coming soon! For now, use journal prompts to reflect on your aspirations.",
    });
  };

  const handleGetSupport = () => {
    toast({
      title: "Support Resources",
      description: "Remember: If you're experiencing serious mental health issues, please contact a healthcare professional.",
    });
  };

  const actions = [
    {
      icon: Bell,
      label: "Set Reminder",
      onClick: handleSetReminder,
    },
    {
      icon: Download,
      label: "Export Data",
      onClick: handleExportData,
    },
    {
      icon: Target,
      label: "View Goals",
      onClick: handleViewGoals,
    },
    {
      icon: Heart,
      label: "Get Support",
      onClick: handleGetSupport,
    },
  ];

  return (
    <Card className="rounded-2xl shadow-sm border-neutral-100">
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-neutral-800 mb-4">Quick Actions</h3>
        
        <div className="grid grid-cols-2 gap-3">
          {actions.map((action, index) => {
            const IconComponent = action.icon;
            
            return (
              <Button
                key={index}
                variant="ghost"
                onClick={action.onClick}
                className="p-3 bg-neutral-50 rounded-xl text-center hover:bg-neutral-100 transition-colors h-auto flex-col space-y-2"
              >
                <IconComponent className="text-primary text-lg" />
                <span className="text-xs font-medium text-neutral-700">{action.label}</span>
              </Button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

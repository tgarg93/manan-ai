import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { RefreshCw, Play, Eye, EyeOff, Trash2, Download } from "lucide-react";
import OnboardingFlow from "@/components/onboarding-flow";

export default function OnboardingTest() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [completedData, setCompletedData] = useState<any>(null);
  const [showData, setShowData] = useState(false);

  // Load any existing onboarding data from localStorage
  const existingData = localStorage.getItem('onboardingData');
  const hasExistingData = existingData && existingData !== 'null';

  const handleOnboardingComplete = (data: any) => {
    setCompletedData(data);
    setShowOnboarding(false);
    setShowData(true);
  };

  const handleOnboardingSkip = () => {
    setShowOnboarding(false);
  };

  const clearData = () => {
    localStorage.removeItem('onboardingData');
    setCompletedData(null);
    setShowData(false);
  };

  const exportData = () => {
    const data = completedData || JSON.parse(existingData || '{}');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'onboarding-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetAndStart = () => {
    clearData();
    setShowOnboarding(true);
  };

  if (showOnboarding) {
    return (
      <OnboardingFlow 
        onComplete={handleOnboardingComplete}
        onSkip={handleOnboardingSkip}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="text-2xl font-light text-purple-600 dark:text-purple-400">मनन</div>
              <span className="text-lg">Onboarding Test Harness</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              Test the conversational onboarding flow without creating new user accounts.
              All data is stored in localStorage for easy testing and iteration.
            </p>
            
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => setShowOnboarding(true)} className="flex items-center gap-2">
                <Play className="h-4 w-4" />
                Start Onboarding
              </Button>
              
              <Button onClick={resetAndStart} variant="outline" className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4" />
                Reset & Start Fresh
              </Button>
              
              {(hasExistingData || completedData) && (
                <>
                  <Button 
                    onClick={() => setShowData(!showData)} 
                    variant="outline" 
                    className="flex items-center gap-2"
                  >
                    {showData ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    {showData ? 'Hide' : 'Show'} Data
                  </Button>
                  
                  <Button onClick={exportData} variant="outline" className="flex items-center gap-2">
                    <Download className="h-4 w-4" />
                    Export JSON
                  </Button>
                  
                  <Button onClick={clearData} variant="destructive" className="flex items-center gap-2">
                    <Trash2 className="h-4 w-4" />
                    Clear Data
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Data Status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Data Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mb-4">
              <Badge variant={hasExistingData || completedData ? "default" : "secondary"}>
                {hasExistingData || completedData ? "Data Available" : "No Data"}
              </Badge>
              {hasExistingData && (
                <Badge variant="outline">Stored in localStorage</Badge>
              )}
              {completedData && (
                <Badge variant="outline">Just Completed</Badge>
              )}
            </div>
            
            {(hasExistingData || completedData) && (
              <p className="text-sm text-muted-foreground">
                {Object.keys(JSON.parse(existingData || JSON.stringify(completedData || {}))).length} fields collected
              </p>
            )}
          </CardContent>
        </Card>

        {/* Data Display */}
        {showData && (hasExistingData || completedData) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Collected Onboarding Data</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(JSON.parse(existingData || JSON.stringify(completedData || {}))).map(([key, value]) => {
                  if (!value) return null;
                  
                  return (
                    <div key={key} className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
                        </Badge>
                      </div>
                      <p className="text-sm bg-muted p-3 rounded-md font-mono">
                        {String(value)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Testing Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Flow Testing:</h4>
              <ul className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>• Click "Start Onboarding" to begin the conversational flow</li>
                <li>• Use "Reset & Start Fresh" to clear data and start over</li>
                <li>• Test skip functionality and back/forward navigation</li>
                <li>• Verify responsive design on different screen sizes</li>
              </ul>
            </div>
            
            <Separator />
            
            <div>
              <h4 className="font-medium mb-2">Data Management:</h4>
              <ul className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>• All data is stored in localStorage for easy testing</li>
                <li>• Export JSON to inspect the complete data structure</li>
                <li>• Clear data to reset the test environment</li>
                <li>• Data persists across browser refreshes</li>
              </ul>
            </div>

            <Separator />
            
            <div>
              <h4 className="font-medium mb-2">Animation & UX:</h4>
              <ul className="text-sm text-muted-foreground space-y-1 ml-4">
                <li>• Test Framer Motion transitions between steps</li>
                <li>• Verify response messages appear after answers</li>
                <li>• Check progress bar updates correctly</li>
                <li>• Test keyboard navigation (Enter to proceed)</li>
              </ul>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
import NavigationHeader from "@/components/navigation-header";
import InsightsPage from "@/components/insights-page";

export default function Insights() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <NavigationHeader />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8 pt-24">
        <InsightsPage />
      </div>
    </div>
  );
}
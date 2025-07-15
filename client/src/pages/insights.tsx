import Layout from "@/components/layout";
import InsightsPage from "@/components/insights-page";

export default function Insights() {
  return (
    <Layout>
      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <InsightsPage />
      </div>
    </Layout>
  );
}
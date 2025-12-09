// components/dividends/dividend-dashboard.tsx
// Updated to use YOUR existing Supabase auth setup

"use client";

import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PortfolioOverview } from "@/components/dividends/portfolio-overview";
import { DividendCalendar } from "@/components/dividends/dividend-calendar";
import { ForecastTool } from "@/components/dividends/forecast-tool";
import { PortfolioHoldings } from "@/components/dividends/portfolio-holdings";
import { DividendHeader } from "@/components/dividends/dividend-header";
import { createClient } from "@/utils/supabase/client";
import { User } from "@supabase/supabase-js";
import { Skeleton } from "@/components/ui/skeleton";

import {
  LayoutDashboard,
  Calendar,
  TrendingUp,
  Search,
  Target,
  Sparkles,
  BarChart3,
  LineChart,
} from "lucide-react";

import {
  usePortfolioList,
  usePortfolioData,
} from "@/lib/hooks/usePortfolioData";
import { ResearchTab } from "@/components/dividends/research-tab";
import { GoalsTab } from "@/components/dividends/goals-tab";
import { StockFundamentals } from "./stock-fundamentals";
import { DividendPrediction } from "./dividend-prediction";

// ==========================================
// Auth Hook - Uses your existing setup
// ==========================================
function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error) {
        console.error("Error fetching user:", error);
      }

      setUser(user);
      setLoading(false);
    };

    fetchUser();
  }, []);

  return { user, userId: user?.id || null, loading };
}

export function DividendDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedPortfolioId, setSelectedPortfolioId] = useState<string | null>(
    null
  );

  // Get current user
  const { user, userId, loading: userLoading } = useCurrentUser();

  // Fetch user's portfolios
  const {
    portfolios,
    loading: portfoliosLoading,
    error: portfoliosError,
  } = usePortfolioList(userId);

  // Set initial portfolio when loaded
  useEffect(() => {
    if (portfolios.length > 0 && !selectedPortfolioId) {
      setSelectedPortfolioId(portfolios[0].id);
    }
  }, [portfolios, selectedPortfolioId]);

  // Fetch selected portfolio data
  const {
    data: portfolioData,
    holdings,
    loading: dataLoading,
    error: dataError,
    refetch,
  } = usePortfolioData(selectedPortfolioId);

  // Loading state
  if (userLoading || portfoliosLoading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <Skeleton className="h-16 w-full mb-6" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please Sign In</h2>
          <p className="text-muted-foreground">
            You need to be logged in to view your portfolios.
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (portfoliosError || dataError) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="text-center text-red-500">
          Error loading data: {(portfoliosError || dataError)?.message}
        </div>
      </div>
    );
  }

  // No portfolios state
  if (portfolios.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <DividendHeader
          portfolios={[]}
          selectedPortfolioId=""
          onPortfolioChange={() => {}}
        />
        <main className="container mx-auto px-4 py-6 max-w-7xl">
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold mb-4">No Portfolios Found</h2>
            <p className="text-muted-foreground mb-6">
              Create your first portfolio to start tracking dividends.
            </p>
            {/* TODO: Add create portfolio button */}
          </div>
        </main>
      </div>
    );
  }

  // Data loading state
  if (dataLoading || !portfolioData) {
    return (
      <div className="min-h-screen bg-background">
        <DividendHeader
          portfolios={portfolios.map((p) => ({ id: p.id, name: p.name }))}
          selectedPortfolioId={selectedPortfolioId || ""}
          onPortfolioChange={setSelectedPortfolioId}
        />
        <main className="container mx-auto px-4 py-6 max-w-7xl">
          <div className="grid gap-4 md:grid-cols-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
          <Skeleton className="h-96 w-full" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <DividendHeader
        portfolios={portfolios.map((p) => ({ id: p.id, name: p.name }))}
        selectedPortfolioId={selectedPortfolioId || ""}
        onPortfolioChange={setSelectedPortfolioId}
      />

      <main className="container mx-auto px-4 py-6 max-w-7xl">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="grid w-full grid-cols-8 lg:w-fit lg:grid-cols-8 gap-1 bg-card p-1">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="calendar" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Calendar</span>
            </TabsTrigger>
            <TabsTrigger value="forecast" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              <span className="hidden sm:inline">Forecast</span>
            </TabsTrigger>
            <TabsTrigger value="prediction" className="flex items-center gap-2">
              <LineChart className="h-4 w-4" />
              <span className="hidden sm:inline">Prediction</span>
            </TabsTrigger>
            <TabsTrigger
              value="fundamentals"
              className="flex items-center gap-2"
            >
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Fundamentals</span>
            </TabsTrigger>
            <TabsTrigger value="research" className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Research</span>
            </TabsTrigger>
            <TabsTrigger value="goals" className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              <span className="hidden sm:inline">Goals</span>
            </TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">AI Advisor</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <PortfolioOverview portfolio={portfolioData} />
            <PortfolioHoldings
              portfolio={portfolioData}
              onTransactionComplete={refetch}
            />
          </TabsContent>

          <TabsContent value="calendar">
            <DividendCalendar portfolio={portfolioData} />
          </TabsContent>

          <TabsContent value="forecast">
            <ForecastTool portfolio={portfolioData} />
          </TabsContent>
          <TabsContent value="prediction">
            <DividendPrediction />
          </TabsContent>
          <TabsContent value="fundamentals">
            <StockFundamentals portfolio={portfolioData} />
          </TabsContent>

          <TabsContent value="research">
            <ResearchTab portfolio={portfolioData} />
          </TabsContent>

          <TabsContent value="goals">
            <GoalsTab portfolio={portfolioData} onRefresh={refetch} />
          </TabsContent>

          <TabsContent value="ai">
            <div className="text-center py-12 text-muted-foreground">
              <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">AI Advisor</h3>
              <p>Coming soon: Get AI-powered stock recommendations</p>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

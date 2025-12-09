"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PortfolioOverview } from "@/components/dividends/portfolio-overview";
import { DividendCalendar } from "@/components/dividends/dividend-calendar";
import { ForecastTool } from "@/components/dividends/forecast-tool";
//import { AiAnalytics } from "@/components/dividends/ai-analytics"
import { PortfolioHoldings } from "@/components/dividends/portfolio-holdings";
import { StockFundamentals } from "@/components/dividends/stock-fundamentals";
import { DividendHeader } from "@/components/dividends/dividend-header";
import {
  LayoutDashboard,
  Calendar,
  TrendingUp,
  Sparkles,
  BarChart3,
} from "lucide-react";
import { portfolios } from "@/lib/sample-data/portfolio-data";

export function DividendDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedPortfolioId, setSelectedPortfolioId] = useState(
    portfolios[0].id
  );

  const selectedPortfolio =
    portfolios.find((p) => p.id === selectedPortfolioId) || portfolios[0];

  return (
    <div className="min-h-screen bg-background">
      <DividendHeader
        portfolios={portfolios.map((p) => ({ id: p.id, name: p.name }))}
        selectedPortfolioId={selectedPortfolioId}
        onPortfolioChange={setSelectedPortfolioId}
      />
      <main className="container mx-auto px-4 py-6 max-w-7xl">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="grid w-full grid-cols-5 lg:w-fit lg:grid-cols-5 gap-1 bg-card p-1">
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
              <span className="hidden sm:inline">10-Year Forecast</span>
            </TabsTrigger>
            <TabsTrigger
              value="fundamentals"
              className="flex items-center gap-2"
            >
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Fundamentals</span>
            </TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">AI Analytics</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <PortfolioOverview portfolio={selectedPortfolio} />
            <PortfolioHoldings portfolio={selectedPortfolio} />
          </TabsContent>

          <TabsContent value="calendar">
            <DividendCalendar portfolio={selectedPortfolio} />
          </TabsContent>

          <TabsContent value="forecast">
            <ForecastTool portfolio={selectedPortfolio} />
          </TabsContent>

          <TabsContent value="fundamentals">
            <StockFundamentals portfolio={selectedPortfolio} />
          </TabsContent>

          <TabsContent value="ai">
            {/* <AiAnalytics portfolio={selectedPortfolio} /> */}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

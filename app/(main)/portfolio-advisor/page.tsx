"use client";

import { useState, useEffect } from "react";
import { DividendHeader } from "@/components/dividends/dividend-header";
//import { PortfolioAdvisor } from "@/components/advisor/portfolio-advisor";
import { PortfolioAdvisor } from "@/components/advisor/portfolio-advisor-openai-working";
//import { PortfolioAdvisor } from "@/components/advisor/portfolio-advisor-claude-working";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/utils/supabase/client";
import { User } from "@supabase/supabase-js";
import {
  usePortfolioList,
  usePortfolioData,
} from "@/lib/hooks/usePortfolioData";

// Auth Hook - Uses existing setup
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

export default function PortfolioAdvisorPage() {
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
    loading: dataLoading,
    error: dataError,
  } = usePortfolioData(selectedPortfolioId);

  // Loading state
  if (userLoading || portfoliosLoading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <Skeleton className="h-16 w-full mb-6" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2 space-y-4">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
          <Skeleton className="h-96 w-full" />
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
            You need to be logged in to access the Portfolio Advisor.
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
              Create your first portfolio to use the Portfolio Advisor.
            </p>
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
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2 space-y-4">
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
            <Skeleton className="h-96 w-full" />
          </div>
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
      <PortfolioAdvisor portfolio={portfolioData} />
    </div>
  );
}

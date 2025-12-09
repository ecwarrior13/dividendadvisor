"use client";

import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { PoliticianHeader } from "@/components/politicians/politician-header";
import { PoliticianOverview } from "@/components/politicians/politician-overview";
import { PoliticianAnalytics } from "@/components/politicians/politician-analytics";
import { PoliticianResearch } from "@/components/politicians/politician-research";
import { LayoutDashboard, Sparkles, Search } from "lucide-react";
import {
  useCongressMembers,
  usePoliticianData,
} from "@/lib/hooks/useCongressData";

export default function PoliticiansPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  // Fetch all congress members for dropdown
  const {
    members,
    loading: membersLoading,
    error: membersError,
  } = useCongressMembers();

  // Set initial member when loaded
  useEffect(() => {
    if (members.length > 0 && !selectedMemberId) {
      setSelectedMemberId(members[0].id);
    }
  }, [members, selectedMemberId]);

  // Fetch selected member's data
  const {
    data: politicianData,
    loading: dataLoading,
    error: dataError,
  } = usePoliticianData(selectedMemberId);

  // Loading state for members
  if (membersLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="border-b-2 border-border bg-card">
          <div className="container mx-auto px-4 py-4 max-w-7xl">
            <Skeleton className="h-10 w-64" />
          </div>
        </div>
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

  // Error state
  if (membersError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4 text-red-600">
            Error Loading Data
          </h2>
          <p className="text-muted-foreground">{membersError}</p>
        </div>
      </div>
    );
  }

  // No members found
  if (members.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <PoliticianHeader
          politicians={[]}
          selectedPoliticianId=""
          onPoliticianChange={() => {}}
        />
        <main className="container mx-auto px-4 py-6 max-w-7xl">
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold mb-4">
              No Congress Members Found
            </h2>
            <p className="text-muted-foreground">
              Add congress member data to get started.
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <PoliticianHeader
        politicians={members}
        selectedPoliticianId={selectedMemberId || ""}
        onPoliticianChange={setSelectedMemberId}
        loading={membersLoading}
      />

      <main className="container mx-auto px-4 py-6 max-w-7xl">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="grid w-full grid-cols-3 lg:w-fit lg:grid-cols-3 gap-1 bg-card p-1">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Portfolio Overview</span>
            </TabsTrigger>
            <TabsTrigger value="researcher" className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Stock Research</span>
            </TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">AI Analytics</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {dataLoading ? (
              <div className="space-y-6">
                <Skeleton className="h-24 w-full" />
                <div className="grid gap-4 md:grid-cols-4">
                  {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} className="h-32 w-full" />
                  ))}
                </div>
                <Skeleton className="h-96 w-full" />
              </div>
            ) : dataError ? (
              <div className="text-center py-12 text-red-600">
                Error loading politician data: {dataError}
              </div>
            ) : politicianData ? (
              <PoliticianOverview politician={politicianData} />
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                Select a politician to view their portfolio
              </div>
            )}
          </TabsContent>

          <TabsContent value="researcher">
            <PoliticianResearch />
          </TabsContent>

          <TabsContent value="ai">
            {politicianData ? (
              <PoliticianAnalytics politician={politicianData} />
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">AI Analytics</h3>
                <p>Select a politician to view AI-powered insights</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

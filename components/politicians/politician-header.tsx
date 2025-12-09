"use client";

import { useState } from "react";
import {
  Users,
  Bell,
  Settings,
  ArrowLeft,
  Search,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { PoliticianListItem } from "@/lib/types/congress";

type PoliticianHeaderProps = {
  politicians: PoliticianListItem[];
  selectedPoliticianId: string;
  onPoliticianChange: (politicianId: string) => void;
  loading?: boolean;
};

export function PoliticianHeader({
  politicians,
  selectedPoliticianId,
  onPoliticianChange,
  loading = false,
}: PoliticianHeaderProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const selectedPolitician = politicians.find(
    (p) => p.id === selectedPoliticianId
  );

  // Filter politicians based on search
  const filteredPoliticians = politicians.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.state?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.party.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group by chamber
  const senatePoliticians = filteredPoliticians.filter(
    (p) => p.chamber === "Senate"
  );
  const housePoliticians = filteredPoliticians.filter(
    (p) => p.chamber === "House"
  );

  const getPartyBadgeVariant = (party: string) => {
    if (party === "Democrat") return "default";
    if (party === "Republican") return "destructive";
    return "secondary";
  };

  const getPartyBadgeClass = (party: string) => {
    if (party === "Democrat") return "bg-blue-600 hover:bg-blue-700";
    if (party === "Republican") return "bg-red-600 hover:bg-red-700";
    return "bg-purple-600 hover:bg-purple-700";
  };

  return (
    <header className="border-b-2 border-border bg-card">
      <div className="container mx-auto px-4 py-4 max-w-7xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dividends">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary shadow-sm">
              <Users className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">
                Congress Stock Tracker
              </h1>
              <p className="text-xs text-muted-foreground">
                Monitor congressional stock trades
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Politician Selector */}
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={open}
                  className="w-[280px] justify-between"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Loading...</span>
                    </div>
                  ) : selectedPolitician ? (
                    <div className="flex items-center gap-2">
                      <span className="truncate">
                        {selectedPolitician.name}
                      </span>
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-xs text-white",
                          getPartyBadgeClass(selectedPolitician.party)
                        )}
                      >
                        {selectedPolitician.party.charAt(0)}
                      </Badge>
                      {selectedPolitician.state && (
                        <span className="text-muted-foreground text-xs">
                          ({selectedPolitician.state})
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">
                      Select politician...
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[350px] p-0" align="end">
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder="Search by name, state, or party..."
                    value={searchQuery}
                    onValueChange={setSearchQuery}
                  />
                  <CommandList className="max-h-[400px]">
                    {filteredPoliticians.length === 0 ? (
                      <CommandEmpty>No politicians found.</CommandEmpty>
                    ) : (
                      <>
                        {senatePoliticians.length > 0 && (
                          <CommandGroup heading="Senate">
                            {senatePoliticians.map((politician) => (
                              <CommandItem
                                key={politician.id}
                                value={politician.id}
                                onSelect={() => {
                                  onPoliticianChange(politician.id);
                                  setOpen(false);
                                  setSearchQuery("");
                                }}
                                className="flex items-center justify-between"
                              >
                                <div className="flex items-center gap-2">
                                  <span>{politician.name}</span>
                                  {politician.state && (
                                    <span className="text-muted-foreground text-xs">
                                      ({politician.state})
                                    </span>
                                  )}
                                </div>
                                <Badge
                                  variant="secondary"
                                  className={cn(
                                    "text-xs text-white",
                                    getPartyBadgeClass(politician.party)
                                  )}
                                >
                                  {politician.party.charAt(0)}
                                </Badge>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        )}

                        {housePoliticians.length > 0 && (
                          <CommandGroup heading="House of Representatives">
                            {housePoliticians.map((politician) => (
                              <CommandItem
                                key={politician.id}
                                value={politician.id}
                                onSelect={() => {
                                  onPoliticianChange(politician.id);
                                  setOpen(false);
                                  setSearchQuery("");
                                }}
                                className="flex items-center justify-between"
                              >
                                <div className="flex items-center gap-2">
                                  <span>{politician.name}</span>
                                  {politician.state && (
                                    <span className="text-muted-foreground text-xs">
                                      ({politician.state})
                                    </span>
                                  )}
                                </div>
                                <Badge
                                  variant="secondary"
                                  className={cn(
                                    "text-xs text-white",
                                    getPartyBadgeClass(politician.party)
                                  )}
                                >
                                  {politician.party.charAt(0)}
                                </Badge>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        )}
                      </>
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            <Button variant="ghost" size="icon">
              <Bell className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon">
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}

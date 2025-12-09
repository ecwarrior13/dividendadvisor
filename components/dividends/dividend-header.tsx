"use client";

import { DollarSign, Bell, Settings, Users, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Link from "next/link";

type HeaderProps = {
  portfolios: { id: string; name: string }[];
  selectedPortfolioId: string;
  onPortfolioChange: (portfolioId: string) => void;
};

export function DividendHeader({
  portfolios,
  selectedPortfolioId,
  onPortfolioChange,
}: HeaderProps) {
  return (
    <header className="border-b-2 border-border bg-card">
      <div className="container mx-auto px-4 py-4 max-w-7xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary shadow-sm">
              <DollarSign className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">
                DividendFlow
              </h1>
              <p className="text-xs text-muted-foreground">
                Track your passive income
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/portfolio-advisor">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2 bg-transparent"
              >
                <Lightbulb className="h-4 w-4" />
                <span className="hidden sm:inline">Advisor</span>
              </Button>
            </Link>
            <Link href="/politicians">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2 bg-transparent"
              >
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Politicians</span>
              </Button>
            </Link>
            <Select
              value={selectedPortfolioId}
              onValueChange={onPortfolioChange}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select portfolio" />
              </SelectTrigger>
              <SelectContent>
                {portfolios.map((portfolio) => (
                  <SelectItem key={portfolio.id} value={portfolio.id}>
                    {portfolio.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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

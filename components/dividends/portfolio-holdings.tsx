"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  Search,
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
  MoreHorizontal,
  ShoppingCart,
  DollarSign,
  RefreshCw,
  MinusCircle,
} from "lucide-react";
import { AddTransactionModal } from "@/components/dividends/add-transaction-modal";
import type { UIPortfolio } from "@/lib/types/database";
import type { TransactionType } from "@/lib/hooks/useTransactions";

interface PortfolioHoldingsProps {
  portfolio: UIPortfolio;
  onTransactionComplete?: () => void;
}

export function PortfolioHoldings({
  portfolio,
  onTransactionComplete,
}: PortfolioHoldingsProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  } | null>(null);

  // Transaction modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [defaultTicker, setDefaultTicker] = useState<string | undefined>();
  const [defaultType, setDefaultType] = useState<TransactionType>("buy");

  const filteredHoldings = portfolio.holdings.filter(
    (holding) =>
      holding.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
      holding.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedHoldings = [...filteredHoldings].sort((a, b) => {
    if (!sortConfig) return 0;
    const aValue = a[sortConfig.key as keyof typeof a];
    const bValue = b[sortConfig.key as keyof typeof b];
    if (typeof aValue === "number" && typeof bValue === "number") {
      return sortConfig.direction === "asc" ? aValue - bValue : bValue - aValue;
    }
    if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
    return 0;
  });

  const handleSort = (key: string) => {
    setSortConfig((current) => ({
      key,
      direction:
        current?.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const totalAnnualIncome = portfolio.holdings.reduce(
    (sum, h) => sum + h.annualIncome,
    0
  );
  const totalValue = portfolio.holdings.reduce(
    (sum, h) => sum + h.shares * h.currentPrice,
    0
  );

  // Open modal with defaults
  const openModal = (ticker?: string, type: TransactionType = "buy") => {
    setDefaultTicker(ticker);
    setDefaultType(type);
    setModalOpen(true);
  };

  // Handle successful transaction
  const handleTransactionSuccess = () => {
    onTransactionComplete?.();
  };

  // Prepare holdings data for the modal
  const existingHoldings = portfolio.holdings.map((h) => ({
    symbol: h.symbol,
    name: h.name,
    shares: h.shares,
  }));

  return (
    <>
      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Portfolio Holdings</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {portfolio.holdings.length} positions • $
                {totalValue.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}{" "}
                total value • ${totalAnnualIncome.toFixed(2)} annual income
              </p>
            </div>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search holdings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-[200px]"
                />
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="shadow-sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Transaction
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => openModal(undefined, "buy")}>
                    <ShoppingCart className="h-4 w-4 mr-2 text-green-600" />
                    Buy Stock
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => openModal(undefined, "sell")}
                  >
                    <MinusCircle className="h-4 w-4 mr-2 text-red-600" />
                    Sell Stock
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => openModal(undefined, "drip")}
                  >
                    <RefreshCw className="h-4 w-4 mr-2 text-blue-600" />
                    DRIP (Reinvest Dividend)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => openModal(undefined, "dividend")}
                  >
                    <DollarSign className="h-4 w-4 mr-2 text-yellow-600" />
                    Cash Dividend Received
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stock</TableHead>
                  <TableHead className="text-right">Shares</TableHead>
                  <TableHead className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSort("currentPrice")}
                      className="h-auto p-0 font-medium"
                    >
                      Price
                      <ArrowUpDown className="ml-1 h-3 w-3" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-right">Gain/Loss</TableHead>
                  <TableHead className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSort("yield")}
                      className="h-auto p-0 font-medium"
                    >
                      Yield
                      <ArrowUpDown className="ml-1 h-3 w-3" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSort("annualIncome")}
                      className="h-auto p-0 font-medium"
                    >
                      Annual Income
                      <ArrowUpDown className="ml-1 h-3 w-3" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-right">Next Payout</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedHoldings.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center py-8 text-muted-foreground"
                    >
                      {searchTerm ? (
                        <>No holdings match "{searchTerm}"</>
                      ) : (
                        <>
                          No holdings yet.{" "}
                          <button
                            className="text-primary hover:underline"
                            onClick={() => openModal(undefined, "buy")}
                          >
                            Add your first position
                          </button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedHoldings.map((holding) => {
                    const totalCost = holding.shares * holding.avgCost;
                    const currentValue = holding.shares * holding.currentPrice;
                    const gainLoss = currentValue - totalCost;
                    const gainLossPercent =
                      totalCost > 0
                        ? ((currentValue - totalCost) / totalCost) * 100
                        : 0;

                    return (
                      <TableRow key={holding.symbol}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 font-bold text-primary">
                              {holding.symbol.slice(0, 2)}
                            </div>
                            <div>
                              <div className="font-medium">
                                {holding.symbol}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {holding.name}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {holding.shares.toLocaleString(undefined, {
                            maximumFractionDigits: 4,
                          })}
                        </TableCell>
                        <TableCell className="text-right">
                          ${holding.currentPrice.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div
                            className={`flex items-center justify-end gap-1 ${
                              gainLoss >= 0 ? "text-green-600" : "text-red-600"
                            }`}
                          >
                            {gainLoss >= 0 ? (
                              <TrendingUp className="h-3 w-3" />
                            ) : (
                              <TrendingDown className="h-3 w-3" />
                            )}
                            <span>
                              {gainLoss >= 0 ? "+" : ""}$
                              {Math.abs(gainLoss).toFixed(2)}
                            </span>
                            <span className="text-xs">
                              ({gainLossPercent >= 0 ? "+" : ""}
                              {gainLossPercent.toFixed(1)}%)
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="secondary" className="font-mono">
                            {holding.yield.toFixed(2)}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium text-green-600">
                          ${holding.annualIncome.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div>
                            <div className="font-medium">
                              {holding.nextPayout}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {holding.frequency}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Actions</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => openModal(holding.symbol, "buy")}
                              >
                                <ShoppingCart className="h-4 w-4 mr-2 text-green-600" />
                                Buy More
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  openModal(holding.symbol, "sell")
                                }
                              >
                                <MinusCircle className="h-4 w-4 mr-2 text-red-600" />
                                Sell
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() =>
                                  openModal(holding.symbol, "drip")
                                }
                              >
                                <RefreshCw className="h-4 w-4 mr-2 text-blue-600" />
                                Record DRIP
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  openModal(holding.symbol, "dividend")
                                }
                              >
                                <DollarSign className="h-4 w-4 mr-2 text-yellow-600" />
                                Record Dividend
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Transaction Modal */}
      <AddTransactionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        portfolioId={portfolio.id}
        existingHoldings={existingHoldings}
        onSuccess={handleTransactionSuccess}
        defaultTicker={defaultTicker}
        defaultType={defaultType}
      />
    </>
  );
}

/*working before transaction add

"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  Search,
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
} from "lucide-react";
import type { Portfolio } from "@/lib/sample-data/portfolio-data";

export function PortfolioHoldings({ portfolio }: { portfolio: Portfolio }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  } | null>(null);

  const filteredHoldings = portfolio.holdings.filter(
    (holding) =>
      holding.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
      holding.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedHoldings = [...filteredHoldings].sort((a, b) => {
    if (!sortConfig) return 0;
    const aValue = a[sortConfig.key as keyof typeof a];
    const bValue = b[sortConfig.key as keyof typeof b];
    if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
    return 0;
  });

  const handleSort = (key: string) => {
    setSortConfig((current) => ({
      key,
      direction:
        current?.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const totalAnnualIncome = portfolio.holdings.reduce(
    (sum, h) => sum + h.annualIncome,
    0
  );
  const totalValue = portfolio.holdings.reduce(
    (sum, h) => sum + h.shares * h.currentPrice,
    0
  );

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Portfolio Holdings</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {portfolio.holdings.length} positions • $
              {totalValue.toLocaleString()} total value • $
              {totalAnnualIncome.toFixed(2)} annual income
            </p>
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search holdings..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 w-[200px]"
              />
            </div>
            <Button className="shadow-sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Position
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Stock</TableHead>
                <TableHead className="text-right">Shares</TableHead>
                <TableHead className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("currentPrice")}
                    className="h-auto p-0 font-medium"
                  >
                    Price
                    <ArrowUpDown className="ml-1 h-3 w-3" />
                  </Button>
                </TableHead>
                <TableHead className="text-right">Gain/Loss</TableHead>
                <TableHead className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("yield")}
                    className="h-auto p-0 font-medium"
                  >
                    Yield
                    <ArrowUpDown className="ml-1 h-3 w-3" />
                  </Button>
                </TableHead>
                <TableHead className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("annualIncome")}
                    className="h-auto p-0 font-medium"
                  >
                    Annual Income
                    <ArrowUpDown className="ml-1 h-3 w-3" />
                  </Button>
                </TableHead>
                <TableHead className="text-right">Next Payout</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedHoldings.map((holding) => {
                const totalCost = holding.shares * holding.avgCost;
                const currentValue = holding.shares * holding.currentPrice;
                const gainLoss = currentValue - totalCost;
                const gainLossPercent =
                  ((currentValue - totalCost) / totalCost) * 100;

                return (
                  <TableRow key={holding.symbol}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 font-bold text-primary">
                          {holding.symbol.slice(0, 2)}
                        </div>
                        <div>
                          <div className="font-medium">{holding.symbol}</div>
                          <div className="text-xs text-muted-foreground">
                            {holding.name}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {holding.shares}
                    </TableCell>
                    <TableCell className="text-right">
                      ${holding.currentPrice.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div
                        className={`flex items-center justify-end gap-1 ${
                          gainLoss >= 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {gainLoss >= 0 ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        <span>
                          {gainLoss >= 0 ? "+" : ""}${gainLoss.toFixed(2)}
                        </span>
                        <span className="text-xs">
                          ({gainLossPercent >= 0 ? "+" : ""}
                          {gainLossPercent.toFixed(1)}%)
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary" className="font-mono">
                        {holding.yield.toFixed(2)}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium text-green-600">
                      ${holding.annualIncome.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div>
                        <div className="font-medium">{holding.nextPayout}</div>
                        <div className="text-xs text-muted-foreground">
                          {holding.frequency}
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
*/

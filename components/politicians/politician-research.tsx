"use client";

import { useState, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  Calendar,
  ArrowUpDown,
  BarChart3,
  Clock,
  AlertCircle,
} from "lucide-react";
import { useTickerTransactions } from "@/lib/hooks/useCongressData";
import { getPartyFullName, formatAmountRange } from "@/lib/types/congress";

type SortField = "date" | "amount" | "member" | "gap";
type SortDirection = "asc" | "desc";
type FilterType = "all" | "BUY" | "SELL";
type TimeFilter = "all" | "30" | "90" | "180" | "365";

export function PoliticianResearch() {
  const [searchInput, setSearchInput] = useState("");
  const [activeTicker, setActiveTicker] = useState<string | null>(null);
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");

  const { transactions, loading, error } = useTickerTransactions(activeTicker);

  const handleSearch = () => {
    const ticker = searchInput.trim().toUpperCase();
    if (ticker) {
      setActiveTicker(ticker);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  // Filter and sort transactions
  const filteredTransactions = useMemo(() => {
    if (!transactions.length) return [];

    let filtered = [...transactions];

    // Filter by transaction type
    if (filterType !== "all") {
      filtered = filtered.filter((tx) => tx.transaction_type === filterType);
    }

    // Filter by time
    if (timeFilter !== "all") {
      const days = parseInt(timeFilter);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      filtered = filtered.filter(
        (tx) => new Date(tx.transaction_date) >= cutoffDate
      );
    }

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case "date":
          comparison =
            new Date(a.transaction_date).getTime() -
            new Date(b.transaction_date).getTime();
          break;
        case "amount":
          const aAmount =
            a.amount_estimated ||
            ((a.amount_min || 0) + (a.amount_max || 0)) / 2;
          const bAmount =
            b.amount_estimated ||
            ((b.amount_min || 0) + (b.amount_max || 0)) / 2;
          comparison = aAmount - bAmount;
          break;
        case "member":
          const aName = a.member?.last_name || "";
          const bName = b.member?.last_name || "";
          comparison = aName.localeCompare(bName);
          break;
        case "gap":
          comparison = (a.reportingGap || 0) - (b.reportingGap || 0);
          break;
      }

      return sortDirection === "desc" ? -comparison : comparison;
    });

    return filtered;
  }, [transactions, filterType, timeFilter, sortField, sortDirection]);

  // Calculate summary stats
  const stats = useMemo(() => {
    if (!filteredTransactions.length) {
      return {
        totalTransactions: 0,
        uniqueMembers: 0,
        buyCount: 0,
        sellCount: 0,
        totalBuyVolume: 0,
        totalSellVolume: 0,
        netFlow: 0,
        sentiment: "neutral" as const,
        avgReportingGap: 0,
        democrats: 0,
        republicans: 0,
      };
    }

    const members = new Set(filteredTransactions.map((tx) => tx.member_id));
    const buys = filteredTransactions.filter(
      (tx) => tx.transaction_type === "BUY"
    );
    const sells = filteredTransactions.filter(
      (tx) => tx.transaction_type === "SELL"
    );

    const calcVolume = (txs: typeof filteredTransactions) =>
      txs.reduce(
        (sum, tx) =>
          sum +
          (tx.amount_estimated ||
            ((tx.amount_min || 0) + (tx.amount_max || 0)) / 2),
        0
      );

    const totalBuyVolume = calcVolume(buys);
    const totalSellVolume = calcVolume(sells);
    const netFlow = totalBuyVolume - totalSellVolume;

    const buyRatio = buys.length / (buys.length + sells.length);
    const sentiment =
      buyRatio > 0.6
        ? ("bullish" as const)
        : buyRatio < 0.4
        ? ("bearish" as const)
        : ("neutral" as const);

    const avgGap =
      filteredTransactions.reduce(
        (sum, tx) => sum + (tx.reportingGap || 0),
        0
      ) / filteredTransactions.length;

    const democrats = new Set(
      filteredTransactions
        .filter((tx) => tx.member?.party === "D")
        .map((tx) => tx.member_id)
    ).size;
    const republicans = new Set(
      filteredTransactions
        .filter((tx) => tx.member?.party === "R")
        .map((tx) => tx.member_id)
    ).size;

    return {
      totalTransactions: filteredTransactions.length,
      uniqueMembers: members.size,
      buyCount: buys.length,
      sellCount: sells.length,
      totalBuyVolume,
      totalSellVolume,
      netFlow,
      sentiment,
      avgReportingGap: Math.round(avgGap),
      democrats,
      republicans,
    };
  }, [filteredTransactions]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const formatVolume = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  return (
    <div className="space-y-6">
      {/* Search Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Stock Research
          </CardTitle>
          <CardDescription>
            Search any stock ticker to see which Congress members are trading it
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 max-w-md">
            <Input
              placeholder="Enter ticker (e.g., NVDA, AAPL, MSFT)"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
              onKeyDown={handleKeyDown}
              className="font-mono"
            />
            <Button onClick={handleSearch} disabled={!searchInput.trim()}>
              <Search className="h-4 w-4 mr-2" />
              Search
            </Button>
          </div>

          {/* Quick search suggestions */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="text-sm text-muted-foreground">Popular:</span>
            {["NVDA", "AAPL", "MSFT", "GOOGL", "AMZN", "TSLA", "META"].map(
              (ticker) => (
                <Button
                  key={ticker}
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    setSearchInput(ticker);
                    setActiveTicker(ticker);
                  }}
                >
                  {ticker}
                </Button>
              )
            )}
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {loading && (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      )}

      {/* Error State */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              <span>Error loading data: {error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {activeTicker && !loading && !error && (
        <>
          {/* Stock Header */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-2xl font-bold">
                    {activeTicker}
                  </CardTitle>
                  <CardDescription>
                    {transactions.length > 0 && transactions[0].company_name
                      ? transactions[0].company_name
                      : "Stock Symbol"}
                  </CardDescription>
                </div>
                {stats.totalTransactions > 0 && (
                  <Badge
                    variant={
                      stats.sentiment === "bullish"
                        ? "default"
                        : stats.sentiment === "bearish"
                        ? "destructive"
                        : "secondary"
                    }
                    className={`text-sm px-3 py-1 ${
                      stats.sentiment === "bullish" ? "bg-green-600" : ""
                    }`}
                  >
                    {stats.sentiment === "bullish" && (
                      <TrendingUp className="h-4 w-4 mr-1" />
                    )}
                    {stats.sentiment === "bearish" && (
                      <TrendingDown className="h-4 w-4 mr-1" />
                    )}
                    {stats.sentiment === "bullish"
                      ? "Bullish Signal"
                      : stats.sentiment === "bearish"
                      ? "Bearish Signal"
                      : "Neutral"}
                  </Badge>
                )}
              </div>
            </CardHeader>
          </Card>

          {/* No Results */}
          {transactions.length === 0 && (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">
                    No Transactions Found
                  </h3>
                  <p>
                    No Congress members have disclosed trades for {activeTicker}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stats Grid */}
          {stats.totalTransactions > 0 && (
            <>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Total Transactions
                    </CardTitle>
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {stats.totalTransactions}
                    </div>
                    <div className="flex gap-2 mt-1">
                      <Badge variant="default" className="bg-green-600 text-xs">
                        {stats.buyCount} Buys
                      </Badge>
                      <Badge variant="destructive" className="text-xs">
                        {stats.sellCount} Sells
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Congress Members
                    </CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {stats.uniqueMembers}
                    </div>
                    <div className="flex gap-2 mt-1">
                      <Badge
                        variant="secondary"
                        className="bg-blue-100 text-blue-700 text-xs"
                      >
                        {stats.democrats} D
                      </Badge>
                      <Badge
                        variant="secondary"
                        className="bg-red-100 text-red-700 text-xs"
                      >
                        {stats.republicans} R
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Net Flow
                    </CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div
                      className={`text-2xl font-bold ${
                        stats.netFlow >= 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {stats.netFlow >= 0 ? "+" : ""}
                      {formatVolume(stats.netFlow)}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Buy: {formatVolume(stats.totalBuyVolume)} / Sell:{" "}
                      {formatVolume(stats.totalSellVolume)}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Avg Disclosure Gap
                    </CardTitle>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div
                      className={`text-2xl font-bold ${
                        stats.avgReportingGap > 45 ? "text-yellow-600" : ""
                      }`}
                    >
                      {stats.avgReportingGap} days
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Time from trade to disclosure
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Filters */}
              <Card>
                <CardContent className="pt-4">
                  <div className="flex flex-wrap gap-4 items-center">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        Type:
                      </span>
                      <Select
                        value={filterType}
                        onValueChange={(v) => setFilterType(v as FilterType)}
                      >
                        <SelectTrigger className="w-[120px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All</SelectItem>
                          <SelectItem value="BUY">Buys Only</SelectItem>
                          <SelectItem value="SELL">Sells Only</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        Time:
                      </span>
                      <Select
                        value={timeFilter}
                        onValueChange={(v) => setTimeFilter(v as TimeFilter)}
                      >
                        <SelectTrigger className="w-[140px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Time</SelectItem>
                          <SelectItem value="30">Last 30 Days</SelectItem>
                          <SelectItem value="90">Last 90 Days</SelectItem>
                          <SelectItem value="180">Last 6 Months</SelectItem>
                          <SelectItem value="365">Last Year</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="ml-auto text-sm text-muted-foreground">
                      Showing {filteredTransactions.length} of{" "}
                      {transactions.length} transactions
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Transactions Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Transaction History</CardTitle>
                  <CardDescription>
                    All disclosed trades for {activeTicker}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-auto p-0 font-medium"
                            onClick={() => toggleSort("date")}
                          >
                            Date
                            <ArrowUpDown className="ml-1 h-3 w-3" />
                          </Button>
                        </TableHead>
                        <TableHead>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-auto p-0 font-medium"
                            onClick={() => toggleSort("member")}
                          >
                            Member
                            <ArrowUpDown className="ml-1 h-3 w-3" />
                          </Button>
                        </TableHead>
                        <TableHead>Party</TableHead>
                        <TableHead>Chamber</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-auto p-0 font-medium"
                            onClick={() => toggleSort("amount")}
                          >
                            Amount
                            <ArrowUpDown className="ml-1 h-3 w-3" />
                          </Button>
                        </TableHead>
                        <TableHead className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-auto p-0 font-medium"
                            onClick={() => toggleSort("gap")}
                          >
                            Disclosure Gap
                            <ArrowUpDown className="ml-1 h-3 w-3" />
                          </Button>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTransactions.map((tx) => (
                        <TableRow key={tx.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              {new Date(
                                tx.transaction_date
                              ).toLocaleDateString()}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {tx.member?.display_name ||
                                `${tx.member?.first_name} ${tx.member?.last_name}` ||
                                "Unknown"}
                            </div>
                            {tx.member?.state && (
                              <div className="text-xs text-muted-foreground">
                                {tx.member.state}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className={
                                tx.member?.party === "D"
                                  ? "bg-blue-100 text-blue-700"
                                  : tx.member?.party === "R"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-purple-100 text-purple-700"
                              }
                            >
                              {tx.member?.party
                                ? getPartyFullName(tx.member.party)
                                : "Unknown"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">
                              {tx.member?.chamber === "senate"
                                ? "Senate"
                                : "House"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                tx.transaction_type === "BUY"
                                  ? "default"
                                  : "destructive"
                              }
                              className={
                                tx.transaction_type === "BUY"
                                  ? "bg-green-600"
                                  : ""
                              }
                            >
                              {tx.transaction_type === "BUY" && (
                                <TrendingUp className="h-3 w-3 mr-1" />
                              )}
                              {tx.transaction_type === "SELL" && (
                                <TrendingDown className="h-3 w-3 mr-1" />
                              )}
                              {tx.transaction_type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatAmountRange(tx.amount_min, tx.amount_max)}
                          </TableCell>
                          <TableCell className="text-right">
                            {tx.reportingGap !== null ? (
                              <span
                                className={
                                  tx.reportingGap > 45
                                    ? "text-yellow-600 font-medium"
                                    : ""
                                }
                              >
                                {tx.reportingGap} days
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  {filteredTransactions.length === 0 &&
                    transactions.length > 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        No transactions match your current filters
                      </div>
                    )}
                </CardContent>
              </Card>

              {/* Summary by Member */}
              <Card>
                <CardHeader>
                  <CardTitle>Activity by Member</CardTitle>
                  <CardDescription>
                    Congress members with the most {activeTicker} trades
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <MemberSummary transactions={filteredTransactions} />
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}

      {/* Initial State */}
      {!activeTicker && !loading && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12 text-muted-foreground">
              <Search className="h-16 w-16 mx-auto mb-4 opacity-30" />
              <h3 className="text-lg font-medium mb-2">Search for a Stock</h3>
              <p className="max-w-md mx-auto">
                Enter a ticker symbol above to see which Congress members have
                been buying or selling that stock.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Member Summary Sub-component
function MemberSummary({ transactions }: { transactions: any[] }) {
  const memberStats = useMemo(() => {
    const stats = new Map<
      string,
      {
        member: any;
        buys: number;
        sells: number;
        totalVolume: number;
        lastDate: string;
      }
    >();

    transactions.forEach((tx) => {
      const memberId = tx.member_id;
      const existing = stats.get(memberId);
      const amount =
        tx.amount_estimated ||
        ((tx.amount_min || 0) + (tx.amount_max || 0)) / 2;

      if (existing) {
        if (tx.transaction_type === "BUY") existing.buys++;
        else if (tx.transaction_type === "SELL") existing.sells++;
        existing.totalVolume += amount;
        if (new Date(tx.transaction_date) > new Date(existing.lastDate)) {
          existing.lastDate = tx.transaction_date;
        }
      } else {
        stats.set(memberId, {
          member: tx.member,
          buys: tx.transaction_type === "BUY" ? 1 : 0,
          sells: tx.transaction_type === "SELL" ? 1 : 0,
          totalVolume: amount,
          lastDate: tx.transaction_date,
        });
      }
    });

    return Array.from(stats.values())
      .sort((a, b) => b.buys + b.sells - (a.buys + a.sells))
      .slice(0, 10);
  }, [transactions]);

  if (memberStats.length === 0) return null;

  const formatVolume = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  return (
    <div className="space-y-3">
      {memberStats.map((stat, index) => (
        <div
          key={stat.member?.id || index}
          className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold">
              {index + 1}
            </div>
            <div>
              <div className="font-medium">
                {stat.member?.display_name || "Unknown Member"}
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Badge
                  variant="secondary"
                  className={`text-xs ${
                    stat.member?.party === "D"
                      ? "bg-blue-100 text-blue-700"
                      : stat.member?.party === "R"
                      ? "bg-red-100 text-red-700"
                      : ""
                  }`}
                >
                  {stat.member?.party || "?"}
                </Badge>
                <span>
                  {stat.member?.chamber === "senate" ? "Senate" : "House"}
                </span>
                {stat.member?.state && <span>• {stat.member.state}</span>}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="text-right">
              <div className="flex gap-2">
                <span className="text-green-600">{stat.buys} buys</span>
                <span className="text-muted-foreground">/</span>
                <span className="text-red-600">{stat.sells} sells</span>
              </div>
              <div className="text-xs text-muted-foreground">
                {formatVolume(stat.totalVolume)} total
              </div>
            </div>
            <div className="text-right text-xs text-muted-foreground w-20">
              Last: {new Date(stat.lastDate).toLocaleDateString()}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Plus,
  ArrowUpDown,
  TrendingUp,
  Building2,
  DollarSign,
  Eye,
} from "lucide-react";
import {
  useStockScreener,
  SECTORS,
  DIVIDEND_FREQUENCIES,
  PRESET_SCREENERS,
  type ScreenerResult,
} from "@/lib/hooks/useStockScreener";

// ==========================================
// Types
// ==========================================

interface StockScreenerProps {
  onSelectStock?: (symbol: string) => void;
  onCompareStocks?: (symbols: string[]) => void;
}

// ==========================================
// Helper Components
// ==========================================

function formatMarketCap(value: number | null): string {
  if (value === null) return "N/A";
  if (value >= 1_000_000_000_000)
    return `$${(value / 1_000_000_000_000).toFixed(1)}T`;
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  return `$${value.toLocaleString()}`;
}

function formatPercent(value: number | null): string {
  if (value === null) return "N/A";
  return `${value.toFixed(2)}%`;
}

function formatPrice(value: number | null): string {
  if (value === null) return "N/A";
  return `$${value.toFixed(2)}`;
}

// ==========================================
// Main Component
// ==========================================

export function StockScreener({
  onSelectStock,
  onCompareStocks,
}: StockScreenerProps) {
  const {
    results,
    totalCount,
    loading,
    error,
    filters,
    updateFilters,
    resetFilters,
    runScreener,
  } = useStockScreener();

  const [filtersOpen, setFiltersOpen] = useState(true);
  const [selectedStocks, setSelectedStocks] = useState<Set<string>>(new Set());

  // Run screener on mount with default filters
  useEffect(() => {
    runScreener();
  }, []);

  const handlePresetSelect = (preset: (typeof PRESET_SCREENERS)[0]) => {
    updateFilters(preset.filters);
    runScreener(preset.filters);
  };

  const handleSearch = () => {
    runScreener();
  };

  const handleReset = () => {
    resetFilters();
    setSelectedStocks(new Set());
  };

  const toggleStockSelection = (symbol: string) => {
    setSelectedStocks((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(symbol)) {
        newSet.delete(symbol);
      } else {
        newSet.add(symbol);
      }
      return newSet;
    });
  };

  const handleCompare = () => {
    if (selectedStocks.size > 0 && onCompareStocks) {
      onCompareStocks(Array.from(selectedStocks));
    }
  };

  const handleSort = (
    column: "dividend_yield" | "market_capitalization" | "pe_ratio" | "name"
  ) => {
    const newOrder =
      filters.sortBy === column && filters.sortOrder === "desc"
        ? "asc"
        : "desc";
    updateFilters({ sortBy: column, sortOrder: newOrder });
    runScreener({ ...filters, sortBy: column, sortOrder: newOrder });
  };

  return (
    <div className="space-y-6">
      {/* Preset Screeners */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Quick Screens
          </CardTitle>
          <CardDescription>
            Start with a preset or customize your own filters
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {PRESET_SCREENERS.map((preset) => (
              <Button
                key={preset.name}
                variant="outline"
                size="sm"
                onClick={() => handlePresetSelect(preset)}
                className="h-auto py-2 px-3"
              >
                <div className="text-left">
                  <div className="font-medium">{preset.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {preset.description}
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
          <CardHeader className="pb-3">
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between cursor-pointer">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Filter className="h-5 w-5 text-primary" />
                  Filters
                </CardTitle>
                <Button variant="ghost" size="sm">
                  {filtersOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </CollapsibleTrigger>
          </CardHeader>

          <CollapsibleContent>
            <CardContent className="space-y-6">
              {/* Dividend Filters */}
              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-green-600" />
                  Dividend Criteria
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="minYield">Min Yield %</Label>
                    <Input
                      id="minYield"
                      type="number"
                      step="0.5"
                      min="0"
                      value={filters.minYield ?? ""}
                      onChange={(e) =>
                        updateFilters({
                          minYield: e.target.value
                            ? parseFloat(e.target.value)
                            : undefined,
                        })
                      }
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="maxYield">Max Yield %</Label>
                    <Input
                      id="maxYield"
                      type="number"
                      step="0.5"
                      min="0"
                      value={filters.maxYield ?? ""}
                      onChange={(e) =>
                        updateFilters({
                          maxYield: e.target.value
                            ? parseFloat(e.target.value)
                            : undefined,
                        })
                      }
                      placeholder="Any"
                    />
                  </div>
                  <div className="col-span-2">
                    <Label>Dividend Frequency</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {DIVIDEND_FREQUENCIES.map((freq) => (
                        <label key={freq} className="flex items-center gap-2">
                          <Checkbox
                            checked={
                              filters.dividendFrequency?.includes(freq) || false
                            }
                            onCheckedChange={(checked) => {
                              const current = filters.dividendFrequency || [];
                              if (checked) {
                                updateFilters({
                                  dividendFrequency: [...current, freq],
                                });
                              } else {
                                updateFilters({
                                  dividendFrequency: current.filter(
                                    (f) => f !== freq
                                  ),
                                });
                              }
                            }}
                          />
                          <span className="text-sm">{freq}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Valuation Filters */}
              <div className="space-y-4">
                <h4 className="font-medium">Valuation</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="maxPE">Max P/E Ratio</Label>
                    <Input
                      id="maxPE"
                      type="number"
                      value={filters.maxPE ?? ""}
                      onChange={(e) =>
                        updateFilters({
                          maxPE: e.target.value
                            ? parseFloat(e.target.value)
                            : undefined,
                        })
                      }
                      placeholder="Any"
                    />
                  </div>
                  <div>
                    <Label htmlFor="maxPB">Max P/B Ratio</Label>
                    <Input
                      id="maxPB"
                      type="number"
                      step="0.5"
                      value={filters.maxPriceToBook ?? ""}
                      onChange={(e) =>
                        updateFilters({
                          maxPriceToBook: e.target.value
                            ? parseFloat(e.target.value)
                            : undefined,
                        })
                      }
                      placeholder="Any"
                    />
                  </div>
                  <div>
                    <Label htmlFor="minProfitMargin">Min Profit Margin %</Label>
                    <Input
                      id="minProfitMargin"
                      type="number"
                      value={filters.minProfitMargin ?? ""}
                      onChange={(e) =>
                        updateFilters({
                          minProfitMargin: e.target.value
                            ? parseFloat(e.target.value)
                            : undefined,
                        })
                      }
                      placeholder="Any"
                    />
                  </div>
                </div>
              </div>

              {/* Size Filters */}
              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Company Size
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="minMarketCap">Min Market Cap</Label>
                    <Select
                      value={filters.minMarketCap?.toString() || "any"}
                      onValueChange={(value) =>
                        updateFilters({
                          minMarketCap:
                            value === "any" ? undefined : parseInt(value),
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Any" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any</SelectItem>
                        <SelectItem value="300000000">$300M+</SelectItem>
                        <SelectItem value="2000000000">$2B+</SelectItem>
                        <SelectItem value="10000000000">$10B+</SelectItem>
                        <SelectItem value="50000000000">$50B+</SelectItem>
                        <SelectItem value="200000000000">$200B+</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="maxMarketCap">Max Market Cap</Label>
                    <Select
                      value={filters.maxMarketCap?.toString() || "any"}
                      onValueChange={(value) =>
                        updateFilters({
                          maxMarketCap:
                            value === "any" ? undefined : parseInt(value),
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Any" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any</SelectItem>
                        <SelectItem value="300000000">Under $300M</SelectItem>
                        <SelectItem value="2000000000">Under $2B</SelectItem>
                        <SelectItem value="10000000000">Under $10B</SelectItem>
                        <SelectItem value="50000000000">Under $50B</SelectItem>
                        <SelectItem value="200000000000">
                          Under $200B
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Sector Filter */}
              <div className="space-y-4">
                <h4 className="font-medium">Sectors</h4>
                <div className="flex flex-wrap gap-2">
                  {SECTORS.map((sector) => (
                    <label key={sector} className="flex items-center gap-2">
                      <Checkbox
                        checked={filters.sectors?.includes(sector) || false}
                        onCheckedChange={(checked) => {
                          const current = filters.sectors || [];
                          if (checked) {
                            updateFilters({ sectors: [...current, sector] });
                          } else {
                            updateFilters({
                              sectors: current.filter((s) => s !== sector),
                            });
                          }
                        }}
                      />
                      <span className="text-sm">{sector}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button onClick={handleSearch} disabled={loading}>
                  <Search className="h-4 w-4 mr-2" />
                  {loading ? "Searching..." : "Run Screener"}
                </Button>
                <Button variant="outline" onClick={handleReset}>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reset
                </Button>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {/* Results */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Results</CardTitle>
              <CardDescription>
                {loading
                  ? "Searching..."
                  : `${results.length} dividend stocks found`}
              </CardDescription>
            </div>
            {selectedStocks.size > 0 && (
              <div className="flex items-center gap-2">
                <Badge variant="secondary">
                  {selectedStocks.size} selected
                </Badge>
                <Button size="sm" onClick={handleCompare}>
                  Compare Selected
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-8 text-destructive">{error}</div>
          ) : results.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No stocks match your criteria. Try adjusting your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={
                          selectedStocks.size === results.length &&
                          results.length > 0
                        }
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedStocks(
                              new Set(results.map((r) => r.symbol))
                            );
                          } else {
                            setSelectedStocks(new Set());
                          }
                        }}
                      />
                    </TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 font-medium"
                        onClick={() => handleSort("name")}
                      >
                        Stock
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 font-medium"
                        onClick={() => handleSort("dividend_yield")}
                      >
                        Yield
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="text-right">Div/Share</TableHead>
                    <TableHead className="text-center">Frequency</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 font-medium"
                        onClick={() => handleSort("pe_ratio")}
                      >
                        P/E
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 font-medium"
                        onClick={() => handleSort("market_capitalization")}
                      >
                        Market Cap
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((stock) => (
                    <TableRow
                      key={stock.symbol}
                      className={
                        selectedStocks.has(stock.symbol) ? "bg-primary/5" : ""
                      }
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedStocks.has(stock.symbol)}
                          onCheckedChange={() =>
                            toggleStockSelection(stock.symbol)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{stock.symbol}</div>
                          <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                            {stock.name}
                          </div>
                          {stock.sector && (
                            <Badge variant="outline" className="text-xs mt-1">
                              {stock.sector}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="font-medium text-green-600">
                          {formatPercent(stock.dividendYield)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatPrice(stock.dividendPerShare)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary" className="text-xs">
                          {stock.dividendFrequency}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatPrice(stock.currentPrice)}
                      </TableCell>
                      <TableCell className="text-right">
                        {stock.peRatio?.toFixed(1) || "N/A"}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatMarketCap(stock.marketCap)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onSelectStock?.(stock.symbol)}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

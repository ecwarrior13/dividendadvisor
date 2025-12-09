"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import {
  CalendarIcon,
  Check,
  ChevronsUpDown,
  DollarSign,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useTransactions,
  type TransactionType,
} from "@/lib/hooks/useTransactions";

// ==========================================
// Types
// ==========================================

interface AddTransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  portfolioId: string;
  existingHoldings: { symbol: string; name: string; shares: number }[];
  onSuccess?: () => void;
  defaultTicker?: string;
  defaultType?: TransactionType;
}

interface TickerOption {
  symbol: string;
  name: string;
  isExisting?: boolean;
}

// ==========================================
// Transaction Type Config
// ==========================================

const TRANSACTION_TYPES: {
  type: TransactionType;
  label: string;
  icon: React.ReactNode;
  color: string;
}[] = [
  {
    type: "buy",
    label: "Buy",
    icon: <TrendingUp className="h-4 w-4" />,
    color: "bg-green-100 text-green-700 border-green-300",
  },
  {
    type: "sell",
    label: "Sell",
    icon: <TrendingDown className="h-4 w-4" />,
    color: "bg-red-100 text-red-700 border-red-300",
  },
  {
    type: "drip",
    label: "DRIP",
    icon: <RefreshCw className="h-4 w-4" />,
    color: "bg-blue-100 text-blue-700 border-blue-300",
  },
  {
    type: "dividend",
    label: "Cash Dividend",
    icon: <DollarSign className="h-4 w-4" />,
    color: "bg-yellow-100 text-yellow-700 border-yellow-300",
  },
];

// ==========================================
// Main Component
// ==========================================

export function AddTransactionModal({
  open,
  onOpenChange,
  portfolioId,
  existingHoldings,
  onSuccess,
  defaultTicker,
  defaultType = "buy",
}: AddTransactionModalProps) {
  // Form state
  const [transactionType, setTransactionType] =
    useState<TransactionType>(defaultType);
  const [ticker, setTicker] = useState(defaultTicker || "");
  const [tickerName, setTickerName] = useState("");
  const [shares, setShares] = useState("");
  const [pricePerShare, setPricePerShare] = useState("");
  const [dividendAmount, setDividendAmount] = useState("");
  const [transactionDate, setTransactionDate] = useState<Date>(new Date());
  const [notes, setNotes] = useState("");

  // UI state
  const [tickerOpen, setTickerOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<TickerOption[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { loading, addTransaction, searchTicker, getCurrentPrice } =
    useTransactions(portfolioId);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (open) {
      setTransactionType(defaultType);
      setTicker(defaultTicker || "");
      setTickerName("");
      setShares("");
      setPricePerShare("");
      setDividendAmount("");
      setTransactionDate(new Date());
      setNotes("");
      setSubmitError(null);

      if (defaultTicker) {
        const existing = existingHoldings.find(
          (h) => h.symbol === defaultTicker
        );
        if (existing) {
          setTickerName(existing.name);
          fetchCurrentPrice(defaultTicker);
        }
      }
    }
  }, [open, defaultTicker, defaultType, existingHoldings]);

  // Search for tickers
  const handleSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query);

      if (!query || query.length < 1) {
        // Show existing holdings as default options
        setSearchResults(
          existingHoldings.map((h) => ({
            symbol: h.symbol,
            name: h.name,
            isExisting: true,
          }))
        );
        return;
      }

      setIsSearching(true);

      // First, filter existing holdings
      const existingMatches = existingHoldings
        .filter(
          (h) =>
            h.symbol.toLowerCase().includes(query.toLowerCase()) ||
            h.name.toLowerCase().includes(query.toLowerCase())
        )
        .map((h) => ({ symbol: h.symbol, name: h.name, isExisting: true }));

      // Then search the database
      const dbResults = await searchTicker(query);

      // Combine, removing duplicates (prefer existing)
      const existingSymbols = new Set(existingMatches.map((e) => e.symbol));
      const newResults = dbResults
        .filter((r) => !existingSymbols.has(r.symbol))
        .map((r) => ({ ...r, isExisting: false }));

      setSearchResults([...existingMatches, ...newResults]);
      setIsSearching(false);
    },
    [existingHoldings, searchTicker]
  );

  // Fetch current price
  const fetchCurrentPrice = async (symbol: string) => {
    const price = await getCurrentPrice(symbol);
    if (price) {
      setPricePerShare(price.toFixed(2));
    }
  };

  // Handle ticker selection
  const handleTickerSelect = (option: TickerOption) => {
    setTicker(option.symbol);
    setTickerName(option.name);
    setTickerOpen(false);
    fetchCurrentPrice(option.symbol);
  };

  // Calculate totals
  const sharesNum = parseFloat(shares) || 0;
  const priceNum = parseFloat(pricePerShare) || 0;
  const dividendNum = parseFloat(dividendAmount) || 0;
  const totalAmount =
    transactionType === "dividend" ? dividendNum : sharesNum * priceNum;

  // Get existing position info
  const existingPosition = existingHoldings.find((h) => h.symbol === ticker);

  // Validation
  const isValid = () => {
    if (!ticker) return false;
    if (
      (transactionType === "sell" || transactionType === "dividend") &&
      !existingPosition
    ) {
      return false;
    }
    if (transactionType === "dividend") {
      return dividendNum > 0;
    }
    if (sharesNum <= 0 || priceNum <= 0) return false;
    if (
      transactionType === "sell" &&
      existingPosition &&
      sharesNum > existingPosition.shares
    ) {
      return false;
    }
    return true;
  };

  // Handle submit
  const handleSubmit = async () => {
    setSubmitError(null);

    const result = await addTransaction({
      portfolioId,
      ticker,
      type: transactionType,
      shares: sharesNum,
      pricePerShare: priceNum,
      totalAmount: transactionType === "dividend" ? dividendNum : undefined,
      transactionDate: format(transactionDate, "yyyy-MM-dd"),
      notes: notes || undefined,
    });

    if (result.success) {
      onOpenChange(false);
      onSuccess?.();
    } else {
      setSubmitError(result.error || "Transaction failed");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Transaction</DialogTitle>
          <DialogDescription>
            Record a new transaction for your portfolio
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Transaction Type Selector */}
          <div className="space-y-2">
            <Label>Transaction Type</Label>
            <div className="grid grid-cols-4 gap-2">
              {TRANSACTION_TYPES.map((type) => (
                <button
                  key={type.type}
                  onClick={() => setTransactionType(type.type)}
                  className={cn(
                    "flex flex-col items-center gap-1 p-3 rounded-lg border-2 transition-all",
                    transactionType === type.type
                      ? type.color + " border-current"
                      : "border-border hover:border-muted-foreground/50"
                  )}
                >
                  {type.icon}
                  <span className="text-xs font-medium">{type.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Ticker Search */}
          <div className="space-y-2">
            <Label>Stock Ticker</Label>
            <Popover open={tickerOpen} onOpenChange={setTickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={tickerOpen}
                  className="w-full justify-between"
                >
                  {ticker ? (
                    <span className="flex items-center gap-2">
                      <span className="font-bold">{ticker}</span>
                      <span className="text-muted-foreground truncate">
                        {tickerName}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      Search ticker or company...
                    </span>
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[400px] p-0" align="start">
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder="Search ticker or company..."
                    value={searchQuery}
                    onValueChange={handleSearch}
                  />
                  <CommandList>
                    {isSearching ? (
                      <div className="flex items-center justify-center py-6">
                        <Loader2 className="h-4 w-4 animate-spin" />
                      </div>
                    ) : searchResults.length === 0 ? (
                      <CommandEmpty>No stocks found.</CommandEmpty>
                    ) : (
                      <>
                        {searchResults.some((r) => r.isExisting) && (
                          <CommandGroup heading="Your Holdings">
                            {searchResults
                              .filter((r) => r.isExisting)
                              .map((option) => (
                                <CommandItem
                                  key={option.symbol}
                                  value={option.symbol}
                                  onSelect={() => handleTickerSelect(option)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      ticker === option.symbol
                                        ? "opacity-100"
                                        : "opacity-0"
                                    )}
                                  />
                                  <span className="font-bold mr-2">
                                    {option.symbol}
                                  </span>
                                  <span className="text-muted-foreground truncate">
                                    {option.name}
                                  </span>
                                </CommandItem>
                              ))}
                          </CommandGroup>
                        )}
                        {searchResults.some((r) => !r.isExisting) && (
                          <CommandGroup heading="Other Stocks">
                            {searchResults
                              .filter((r) => !r.isExisting)
                              .map((option) => (
                                <CommandItem
                                  key={option.symbol}
                                  value={option.symbol}
                                  onSelect={() => handleTickerSelect(option)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      ticker === option.symbol
                                        ? "opacity-100"
                                        : "opacity-0"
                                    )}
                                  />
                                  <span className="font-bold mr-2">
                                    {option.symbol}
                                  </span>
                                  <span className="text-muted-foreground truncate">
                                    {option.name}
                                  </span>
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

            {/* Show existing position info */}
            {existingPosition && (
              <p className="text-sm text-muted-foreground">
                Current position: {existingPosition.shares} shares
              </p>
            )}

            {/* Warning for sell/dividend without position */}
            {(transactionType === "sell" || transactionType === "dividend") &&
              ticker &&
              !existingPosition && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  You don't own this stock
                </p>
              )}
          </div>

          {/* Shares and Price (for buy/sell/drip) */}
          {transactionType !== "dividend" && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="shares">Number of Shares</Label>
                <Input
                  id="shares"
                  type="number"
                  step="0.0001"
                  min="0"
                  placeholder="0"
                  value={shares}
                  onChange={(e) => setShares(e.target.value)}
                />
                {transactionType === "sell" &&
                  existingPosition &&
                  sharesNum > existingPosition.shares && (
                    <p className="text-xs text-destructive">
                      Exceeds available shares ({existingPosition.shares})
                    </p>
                  )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price per Share</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    $
                  </span>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="pl-7"
                    value={pricePerShare}
                    onChange={(e) => setPricePerShare(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Dividend Amount (for cash dividend) */}
          {transactionType === "dividend" && (
            <div className="space-y-2">
              <Label htmlFor="dividendAmount">Dividend Amount Received</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  $
                </span>
                <Input
                  id="dividendAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  className="pl-7"
                  value={dividendAmount}
                  onChange={(e) => setDividendAmount(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Transaction Date */}
          <div className="space-y-2">
            <Label>Transaction Date</Label>
            <Popover open={dateOpen} onOpenChange={setDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !transactionDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {transactionDate
                    ? format(transactionDate, "PPP")
                    : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={transactionDate}
                  onSelect={(date) => {
                    if (date) {
                      setTransactionDate(date);
                      setDateOpen(false);
                    }
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about this transaction..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          {/* Summary */}
          {totalAmount > 0 && (
            <div className="rounded-lg bg-muted p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  {transactionType === "buy" || transactionType === "drip"
                    ? "Total Cost"
                    : transactionType === "sell"
                    ? "Total Proceeds"
                    : "Dividend Amount"}
                </span>
                <span
                  className={cn(
                    "text-xl font-bold",
                    transactionType === "buy"
                      ? "text-red-600"
                      : transactionType === "sell" ||
                        transactionType === "dividend" ||
                        transactionType === "drip"
                      ? "text-green-600"
                      : ""
                  )}
                >
                  {transactionType === "buy" ? "-" : "+"}$
                  {totalAmount.toFixed(2)}
                </span>
              </div>
              {transactionType !== "dividend" && sharesNum > 0 && (
                <p className="text-sm text-muted-foreground mt-1">
                  {sharesNum} shares × ${priceNum.toFixed(2)} per share
                </p>
              )}
            </div>
          )}

          {/* Error Message */}
          {submitError && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3">
              <p className="text-sm text-destructive flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                {submitError}
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || !isValid()}
            className={cn(
              transactionType === "buy" && "bg-green-600 hover:bg-green-700",
              transactionType === "sell" && "bg-red-600 hover:bg-red-700",
              transactionType === "drip" && "bg-blue-600 hover:bg-blue-700",
              transactionType === "dividend" &&
                "bg-yellow-600 hover:bg-yellow-700"
            )}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                {transactionType === "buy" && "Record Purchase"}
                {transactionType === "sell" && "Record Sale"}
                {transactionType === "drip" && "Record DRIP"}
                {transactionType === "dividend" && "Record Dividend"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

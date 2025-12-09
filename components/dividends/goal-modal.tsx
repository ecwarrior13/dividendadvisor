"use client";

import { useState, useEffect } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon, Loader2, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type GoalType,
  type GoalInput,
  type PortfolioGoal,
  GOAL_TYPE_INFO,
} from "@/lib/hooks/usePortfolioGoals";

interface GoalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: GoalInput) => Promise<{ success: boolean; error?: string }>;
  existingGoal?: PortfolioGoal;
  sectors: string[];
  tickers: { symbol: string; name: string }[];
}

const GOAL_TYPES: GoalType[] = [
  "monthly_income",
  "annual_income",
  "sector_allocation",
  "position_allocation",
  "min_yield",
  "max_yield",
  "dividend_growth",
];

export function GoalModal({
  open,
  onOpenChange,
  onSubmit,
  existingGoal,
  sectors,
  tickers,
}: GoalModalProps) {
  const [goalType, setGoalType] = useState<GoalType>("monthly_income");
  const [targetValue, setTargetValue] = useState("");
  const [targetSector, setTargetSector] = useState<string>("");
  const [targetTicker, setTargetTicker] = useState<string>("");
  const [targetDate, setTargetDate] = useState<Date | undefined>();
  const [priority, setPriority] = useState("1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateOpen, setDateOpen] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      if (existingGoal) {
        setGoalType(existingGoal.goal_type);
        setTargetValue(existingGoal.target_value.toString());
        setTargetSector(existingGoal.target_sector || "");
        setTargetTicker(existingGoal.target_ticker || "");
        setTargetDate(
          existingGoal.target_date
            ? new Date(existingGoal.target_date)
            : undefined
        );
        setPriority(existingGoal.priority.toString());
      } else {
        setGoalType("monthly_income");
        setTargetValue("");
        setTargetSector("");
        setTargetTicker("");
        setTargetDate(undefined);
        setPriority("1");
      }
      setError(null);
    }
  }, [open, existingGoal]);

  const goalInfo = GOAL_TYPE_INFO[goalType];
  const needsSector = goalType === "sector_allocation";
  const needsTicker = goalType === "position_allocation";

  const isValid = () => {
    if (!targetValue || parseFloat(targetValue) <= 0) return false;
    if (needsSector && !targetSector) return false;
    if (needsTicker && !targetTicker) return false;
    return true;
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    const input: GoalInput = {
      goal_type: goalType,
      target_value: parseFloat(targetValue),
      target_sector: needsSector ? targetSector : undefined,
      target_ticker: needsTicker ? targetTicker : undefined,
      target_date: targetDate ? format(targetDate, "yyyy-MM-dd") : undefined,
      priority: parseInt(priority),
    };

    const result = await onSubmit(input);
    setLoading(false);

    if (result.success) {
      onOpenChange(false);
    } else {
      setError(result.error || "Failed to save goal");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            {existingGoal ? "Edit Goal" : "Add New Goal"}
          </DialogTitle>
          <DialogDescription>
            Set a target for your dividend portfolio
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Goal Type */}
          <div className="space-y-2">
            <Label>Goal Type</Label>
            <Select
              value={goalType}
              onValueChange={(v) => setGoalType(v as GoalType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GOAL_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    <span className="flex items-center gap-2">
                      <span>{GOAL_TYPE_INFO[type].icon}</span>
                      <span>{GOAL_TYPE_INFO[type].label}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              {goalInfo.description}
            </p>
          </div>

          {/* Target Value */}
          <div className="space-y-2">
            <Label>Target Value</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {goalInfo.unit === "$" ? "$" : ""}
              </span>
              <Input
                type="number"
                step={goalInfo.unit === "$" ? "100" : "0.1"}
                min="0"
                placeholder={goalInfo.unit === "$" ? "1000" : "5"}
                className={goalInfo.unit === "$" ? "pl-7" : ""}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
              />
              {goalInfo.unit === "%" && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  %
                </span>
              )}
            </div>
          </div>

          {/* Sector Selection (for sector_allocation) */}
          {needsSector && (
            <div className="space-y-2">
              <Label>Sector</Label>
              <Select value={targetSector} onValueChange={setTargetSector}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a sector" />
                </SelectTrigger>
                <SelectContent>
                  {sectors.map((sector) => (
                    <SelectItem key={sector} value={sector}>
                      {sector}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Ticker Selection (for position_allocation) */}
          {needsTicker && (
            <div className="space-y-2">
              <Label>Stock</Label>
              <Select value={targetTicker} onValueChange={setTargetTicker}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a stock" />
                </SelectTrigger>
                <SelectContent>
                  {tickers.map((t) => (
                    <SelectItem key={t.symbol} value={t.symbol}>
                      <span className="font-medium">{t.symbol}</span>
                      <span className="text-muted-foreground ml-2">
                        {t.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Target Date (optional) */}
          <div className="space-y-2">
            <Label>Target Date (optional)</Label>
            <Popover open={dateOpen} onOpenChange={setDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !targetDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {targetDate ? format(targetDate, "PPP") : "No target date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={targetDate}
                  onSelect={(date) => {
                    setTargetDate(date);
                    setDateOpen(false);
                  }}
                  disabled={(date) => date < new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            {targetDate && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setTargetDate(undefined)}
                className="text-xs"
              >
                Clear date
              </Button>
            )}
          </div>

          {/* Priority */}
          <div className="space-y-2">
            <Label>Priority</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">🔴 High Priority</SelectItem>
                <SelectItem value="2">🟡 Medium Priority</SelectItem>
                <SelectItem value="3">🟢 Low Priority</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Error */}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading || !isValid()}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : existingGoal ? (
              "Update Goal"
            ) : (
              "Add Goal"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

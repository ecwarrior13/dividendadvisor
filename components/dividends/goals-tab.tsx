"use client";

import { useState, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Target,
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  PieChart,
  Calculator,
  ArrowRight,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  PieChart as RechartsPie,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
} from "recharts";
import { GoalModal } from "@/components/dividends/goal-modal";
import {
  usePortfolioGoals,
  calculateGoalProgress,
  calculateRebalanceSuggestions,
  simulateContribution,
  GOAL_TYPE_INFO,
  type PortfolioGoal,
  type GoalProgress,
  type GoalInput,
} from "@/lib/hooks/usePortfolioGoals";
import type { UIPortfolio } from "@/lib/types/database";

// ==========================================
// Color Palette for Charts
// ==========================================

const SECTOR_COLORS = [
  "#e05090",
  "#60b0c0",
  "#f0c060",
  "#d07090",
  "#80c0b0",
  "#7c3aed",
  "#2563eb",
  "#dc2626",
  "#16a34a",
  "#ca8a04",
  "#0891b2",
  "#be185d",
];

// ==========================================
// Types
// ==========================================

interface GoalsTabProps {
  portfolio: UIPortfolio;
  onRefresh?: () => void;
}

// ==========================================
// Main Component
// ==========================================

export function GoalsTab({ portfolio, onRefresh }: GoalsTabProps) {
  const { goals, loading, addGoal, updateGoal, deleteGoal, fetchGoals } =
    usePortfolioGoals(portfolio.id);

  // Modal state
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<PortfolioGoal | undefined>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [goalToDelete, setGoalToDelete] = useState<PortfolioGoal | null>(null);

  // Contribution simulator state
  const [contributionAmount, setContributionAmount] = useState(500);

  // Calculate portfolio metrics
  const portfolioMetrics = useMemo(() => {
    const totalValue = portfolio.holdings.reduce(
      (sum, h) => sum + h.shares * h.currentPrice,
      0
    );
    const annualIncome = portfolio.holdings.reduce(
      (sum, h) => sum + h.annualIncome,
      0
    );
    const monthlyIncome = annualIncome / 12;
    const avgYield = totalValue > 0 ? (annualIncome / totalValue) * 100 : 0;

    // Sector allocations
    const sectorMap = new Map<string, number>();
    portfolio.holdings.forEach((h) => {
      const value = h.shares * h.currentPrice;
      sectorMap.set(h.sector, (sectorMap.get(h.sector) || 0) + value);
    });
    const sectorAllocations = Array.from(sectorMap.entries()).map(
      ([sector, value]) => ({
        sector,
        percent: totalValue > 0 ? (value / totalValue) * 100 : 0,
        value,
      })
    );

    // Position allocations
    const positionAllocations = portfolio.holdings.map((h) => ({
      ticker: h.symbol,
      percent:
        totalValue > 0 ? ((h.shares * h.currentPrice) / totalValue) * 100 : 0,
      value: h.shares * h.currentPrice,
    }));

    return {
      totalValue,
      annualIncome,
      monthlyIncome,
      avgYield,
      sectorAllocations,
      positionAllocations,
      dividendGrowthRate: null, // Would need historical data
    };
  }, [portfolio]);

  // Calculate goal progress
  const goalProgress = useMemo(() => {
    return goals.map((goal) => calculateGoalProgress(goal, portfolioMetrics));
  }, [goals, portfolioMetrics]);

  // Calculate rebalancing suggestions
  const rebalanceSuggestions = useMemo(() => {
    const holdingsData = portfolio.holdings.map((h) => ({
      ticker: h.symbol,
      name: h.name,
      currentValue: h.shares * h.currentPrice,
      currentPrice: h.currentPrice,
      yield: h.yield,
      sector: h.sector,
    }));
    return calculateRebalanceSuggestions(
      holdingsData,
      goals,
      portfolioMetrics.totalValue
    );
  }, [portfolio, goals, portfolioMetrics]);

  // Simulate contribution
  const contributionSim = useMemo(() => {
    const holdingsData = portfolio.holdings.map((h) => ({
      ticker: h.symbol,
      name: h.name,
      currentValue: h.shares * h.currentPrice,
      currentPrice: h.currentPrice,
      yield: h.yield,
      annualIncome: h.annualIncome,
      sector: h.sector,
    }));
    return simulateContribution(
      contributionAmount,
      holdingsData,
      goals,
      portfolioMetrics.totalValue,
      portfolioMetrics.annualIncome
    );
  }, [contributionAmount, portfolio, goals, portfolioMetrics]);

  // Get unique sectors and tickers for the modal
  const sectors = [...new Set(portfolio.holdings.map((h) => h.sector))];
  const tickers = portfolio.holdings.map((h) => ({
    symbol: h.symbol,
    name: h.name,
  }));

  // Handlers
  const handleAddGoal = async (input: GoalInput) => {
    return await addGoal(input);
  };

  const handleUpdateGoal = async (input: GoalInput) => {
    if (!editingGoal) return { success: false, error: "No goal selected" };
    return await updateGoal(editingGoal.id, input);
  };

  const handleDeleteGoal = async () => {
    if (!goalToDelete) return;
    await deleteGoal(goalToDelete.id);
    setDeleteDialogOpen(false);
    setGoalToDelete(null);
  };

  const openEditModal = (goal: PortfolioGoal) => {
    setEditingGoal(goal);
    setGoalModalOpen(true);
  };

  const openAddModal = () => {
    setEditingGoal(undefined);
    setGoalModalOpen(true);
  };

  const confirmDelete = (goal: PortfolioGoal) => {
    setGoalToDelete(goal);
    setDeleteDialogOpen(true);
  };

  // Sector chart data
  const sectorChartData = portfolioMetrics.sectorAllocations.map((s, i) => ({
    name: s.sector,
    value: parseFloat(s.percent.toFixed(1)),
    color: SECTOR_COLORS[i % SECTOR_COLORS.length],
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Goals & Rebalancing</h2>
          <p className="text-muted-foreground">
            Track your targets and optimize your portfolio
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4 mr-2" />
          Add Goal
        </Button>
      </div>

      {/* Goal Progress Cards */}
      {goalProgress.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {goalProgress.map((progress) => (
            <GoalCard
              key={progress.goal.id}
              progress={progress}
              onEdit={() => openEditModal(progress.goal)}
              onDelete={() => confirmDelete(progress.goal)}
            />
          ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Target className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No goals yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Set income targets, allocation limits, and more to stay on track
            </p>
            <Button onClick={openAddModal}>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Goal
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Portfolio Allocation Section */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Sector Allocation */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5 text-primary" />
              Sector Allocation
            </CardTitle>
            <CardDescription>
              Current distribution across sectors
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <div className="h-[200px] w-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPie>
                    <Pie
                      data={sectorChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {sectorChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => [`${value}%`, "Allocation"]}
                    />
                  </RechartsPie>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2">
                {sectorChartData.map((sector, i) => {
                  const limit = goals.find(
                    (g) =>
                      g.goal_type === "sector_allocation" &&
                      g.target_sector === sector.name
                  );
                  const isOverLimit =
                    limit && sector.value > limit.target_value;

                  return (
                    <div
                      key={sector.name}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: sector.color }}
                        />
                        <span>{sector.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            isOverLimit ? "text-red-600 font-medium" : ""
                          }
                        >
                          {sector.value}%
                        </span>
                        {limit && (
                          <span className="text-muted-foreground text-xs">
                            / {limit.target_value}%
                          </span>
                        )}
                        {isOverLimit && (
                          <AlertTriangle className="h-3 w-3 text-red-600" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Position Allocation */}
        <Card>
          <CardHeader>
            <CardTitle>Position Weights</CardTitle>
            <CardDescription>Individual stock allocations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {portfolioMetrics.positionAllocations
                .sort((a, b) => b.percent - a.percent)
                .slice(0, 8)
                .map((pos) => {
                  const limit = goals.find(
                    (g) =>
                      g.goal_type === "position_allocation" &&
                      g.target_ticker === pos.ticker
                  );
                  const isOverLimit = limit && pos.percent > limit.target_value;

                  return (
                    <div key={pos.ticker} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{pos.ticker}</span>
                        <div className="flex items-center gap-2">
                          <span className={isOverLimit ? "text-red-600" : ""}>
                            {pos.percent.toFixed(1)}%
                          </span>
                          {limit && (
                            <span className="text-muted-foreground text-xs">
                              (max {limit.target_value}%)
                            </span>
                          )}
                          {isOverLimit && (
                            <AlertTriangle className="h-3 w-3 text-red-600" />
                          )}
                        </div>
                      </div>
                      <Progress
                        value={pos.percent}
                        className={`h-2 ${
                          isOverLimit ? "[&>div]:bg-red-500" : ""
                        }`}
                      />
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rebalancing Suggestions */}
      {rebalanceSuggestions.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-800">
              <AlertTriangle className="h-5 w-5" />
              Rebalancing Suggestions
            </CardTitle>
            <CardDescription>
              Actions to align your portfolio with your goals
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stock</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">Suggested</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rebalanceSuggestions.map((suggestion) => (
                  <TableRow key={suggestion.ticker}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{suggestion.ticker}</div>
                        <div className="text-xs text-muted-foreground">
                          {suggestion.name}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          suggestion.action === "sell"
                            ? "destructive"
                            : "default"
                        }
                      >
                        {suggestion.action === "sell" ? (
                          <TrendingDown className="h-3 w-3 mr-1" />
                        ) : (
                          <TrendingUp className="h-3 w-3 mr-1" />
                        )}
                        {suggestion.action.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {suggestion.reason}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="font-medium">
                        {suggestion.suggestedShares} shares
                      </div>
                      <div className="text-xs text-muted-foreground">
                        ~${suggestion.suggestedAmount.toFixed(0)}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Contribution Simulator */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-primary" />
            Contribution Simulator
          </CardTitle>
          <CardDescription>
            See how a contribution would be allocated based on your goals
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Amount Slider */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Contribution Amount</Label>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold text-primary">
                  ${contributionAmount.toLocaleString()}
                </span>
              </div>
            </div>
            <Slider
              value={[contributionAmount]}
              onValueChange={(v) => setContributionAmount(v[0])}
              min={100}
              max={10000}
              step={100}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>$100</span>
              <span>$10,000</span>
            </div>
          </div>

          {/* Allocation Results */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Suggested Allocations */}
            <div>
              <h4 className="font-medium mb-3">Suggested Allocation</h4>
              {contributionSim.allocations.length > 0 ? (
                <div className="space-y-2">
                  {contributionSim.allocations.map((alloc) => (
                    <div
                      key={alloc.ticker}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    >
                      <div>
                        <div className="font-medium">{alloc.ticker}</div>
                        <div className="text-xs text-muted-foreground">
                          {alloc.reason}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-green-600">
                          +{alloc.shares} shares
                        </div>
                        <div className="text-xs text-muted-foreground">
                          ${alloc.amount.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Add holdings to see allocation suggestions
                </p>
              )}
            </div>

            {/* Income Projection */}
            <div>
              <h4 className="font-medium mb-3">Income Impact</h4>
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-green-800">
                      Monthly Income
                    </span>
                    <ArrowRight className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg text-muted-foreground">
                      ${portfolioMetrics.monthlyIncome.toFixed(0)}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                    <span className="text-xl font-bold text-green-700">
                      ${contributionSim.projectedIncome.monthly.toFixed(0)}
                    </span>
                  </div>
                  <div className="text-sm text-green-600 mt-1">
                    +$
                    {(contributionSim.projectedIncome.increase / 12).toFixed(2)}
                    /mo
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-muted/50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm">Annual Income</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg text-muted-foreground">
                      ${portfolioMetrics.annualIncome.toFixed(0)}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                    <span className="text-xl font-bold">
                      ${contributionSim.projectedIncome.annual.toFixed(0)}
                    </span>
                  </div>
                  <div className="text-sm text-green-600 mt-1">
                    +${contributionSim.projectedIncome.increase.toFixed(2)}/yr
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Goal Modal */}
      <GoalModal
        open={goalModalOpen}
        onOpenChange={(open) => {
          setGoalModalOpen(open);
          if (!open) setEditingGoal(undefined);
        }}
        onSubmit={editingGoal ? handleUpdateGoal : handleAddGoal}
        existingGoal={editingGoal}
        sectors={sectors}
        tickers={tickers}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Goal</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this goal? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteGoal}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ==========================================
// Goal Card Component
// ==========================================

function GoalCard({
  progress,
  onEdit,
  onDelete,
}: {
  progress: GoalProgress;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const {
    goal,
    currentValue,
    progressPercent,
    isAchieved,
    isOverLimit,
    gap,
    statusColor,
    statusText,
  } = progress;
  const info = GOAL_TYPE_INFO[goal.goal_type];
  const isLimitGoal = [
    "sector_allocation",
    "position_allocation",
    "max_yield",
  ].includes(goal.goal_type);

  const formatValue = (value: number) => {
    if (info.unit === "$") {
      return `$${value.toLocaleString(undefined, {
        maximumFractionDigits: 0,
      })}`;
    }
    return `${value.toFixed(1)}%`;
  };

  return (
    <Card
      className={`relative overflow-hidden ${
        statusColor === "green"
          ? "border-green-200"
          : statusColor === "yellow"
          ? "border-yellow-200"
          : "border-red-200"
      }`}
    >
      {/* Status indicator bar */}
      <div
        className={`absolute top-0 left-0 right-0 h-1 ${
          statusColor === "green"
            ? "bg-green-500"
            : statusColor === "yellow"
            ? "bg-yellow-500"
            : "bg-red-500"
        }`}
      />

      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{info.icon}</span>
            <div>
              <CardTitle className="text-base">{info.label}</CardTitle>
              {goal.target_sector && (
                <Badge variant="outline" className="mt-1">
                  {goal.target_sector}
                </Badge>
              )}
              {goal.target_ticker && (
                <Badge variant="outline" className="mt-1">
                  {goal.target_ticker}
                </Badge>
              )}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>
                <Pencil className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDelete} className="text-destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-3">
          {/* Progress display */}
          <div className="flex items-end justify-between">
            <div>
              <div className="text-2xl font-bold">
                {formatValue(currentValue)}
              </div>
              <div className="text-sm text-muted-foreground">
                {isLimitGoal ? "of" : "of"} {formatValue(goal.target_value)}{" "}
                {isLimitGoal ? "limit" : "target"}
              </div>
            </div>
            <div className="text-right">
              {isAchieved ? (
                <div className="flex items-center gap-1 text-green-600">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-sm font-medium">{statusText}</span>
                </div>
              ) : isOverLimit ? (
                <div className="flex items-center gap-1 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                  <span className="text-sm font-medium">{statusText}</span>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  {statusText}
                </div>
              )}
            </div>
          </div>

          {/* Progress bar */}
          <Progress
            value={Math.min(progressPercent, 100)}
            className={`h-2 ${
              statusColor === "green"
                ? "[&>div]:bg-green-500"
                : statusColor === "yellow"
                ? "[&>div]:bg-yellow-500"
                : "[&>div]:bg-red-500"
            }`}
          />

          {/* Gap info */}
          {!isAchieved && !isOverLimit && (
            <p className="text-xs text-muted-foreground">
              {formatValue(Math.abs(gap))} {gap > 0 ? "to go" : "over"}
            </p>
          )}

          {/* Target date */}
          {goal.target_date && (
            <p className="text-xs text-muted-foreground">
              Target: {new Date(goal.target_date).toLocaleDateString()}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  PiggyBank,
  Calendar,
  Percent,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import type { UIPortfolio } from "@/lib/types/database";

export function PortfolioOverview({ portfolio }: { portfolio: UIPortfolio }) {
  // Calculate real stats from holdings
  const calculatedStats = useMemo(() => {
    const holdings = portfolio.holdings || [];

    // Calculate total portfolio value and cost basis
    let totalValue = 0;
    let totalCostBasis = 0;
    let totalAnnualIncome = 0;

    holdings.forEach((holding) => {
      const currentValue = holding.shares * holding.currentPrice;
      const costBasis = holding.shares * holding.avgCost;
      totalValue += currentValue;
      totalCostBasis += costBasis;
      totalAnnualIncome += holding.annualIncome;
    });

    // Calculate gain/loss
    const totalGainLoss = totalValue - totalCostBasis;
    const totalGainLossPercent =
      totalCostBasis > 0 ? (totalGainLoss / totalCostBasis) * 100 : 0;

    // Calculate weighted average yield
    const avgYield =
      totalValue > 0 ? (totalAnnualIncome / totalValue) * 100 : 0;

    // Find next payout and calculate days until
    let nextPayoutAmount = 0;
    let nextPayoutDate = "N/A";
    let daysUntilPayout = 0;

    if (portfolio.upcomingPayouts && portfolio.upcomingPayouts.length > 0) {
      const nextPayout = portfolio.upcomingPayouts[0];
      nextPayoutAmount = nextPayout.amount;
      nextPayoutDate = nextPayout.date;

      // Calculate days until payout
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Parse the date string (e.g., "Dec 15" or "Jan 10")
      const payoutDateParts = nextPayout.date.match(/([A-Za-z]+)\s+(\d+)/);
      if (payoutDateParts) {
        const months: Record<string, number> = {
          Jan: 0,
          Feb: 1,
          Mar: 2,
          Apr: 3,
          May: 4,
          Jun: 5,
          Jul: 6,
          Aug: 7,
          Sep: 8,
          Oct: 9,
          Nov: 10,
          Dec: 11,
        };
        const month = months[payoutDateParts[1]];
        const day = parseInt(payoutDateParts[2]);

        if (month !== undefined) {
          let year = today.getFullYear();
          const payoutDate = new Date(year, month, day);

          // If the date has passed this year, assume next year
          if (payoutDate < today) {
            payoutDate.setFullYear(year + 1);
          }

          const diffTime = payoutDate.getTime() - today.getTime();
          daysUntilPayout = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        }
      }
    }

    // Calculate monthly income trend (compare last month to average)
    let incomeChange = 0;
    if (portfolio.monthlyTotals && portfolio.monthlyTotals.length > 1) {
      const amounts = portfolio.monthlyTotals.map((m) => m.amount);
      const average = amounts.reduce((a, b) => a + b, 0) / amounts.length;
      const lastMonth = amounts[amounts.length - 1];
      incomeChange = average > 0 ? ((lastMonth - average) / average) * 100 : 0;
    }

    return {
      totalValue,
      totalCostBasis,
      totalGainLoss,
      totalGainLossPercent,
      totalAnnualIncome,
      avgYield,
      nextPayoutAmount,
      nextPayoutDate,
      daysUntilPayout,
      incomeChange,
      holdingCount: holdings.length,
    };
  }, [portfolio]);

  // Parse cash balance from stats
  const cashBalance = useMemo(() => {
    const cashStr = portfolio.stats.cashBalance || "$0";
    return parseFloat(cashStr.replace(/[^0-9.-]+/g, "")) || 0;
  }, [portfolio.stats.cashBalance]);

  const totalPortfolioValue = calculatedStats.totalValue + cashBalance;

  const stats = [
    {
      title: "Annual Income",
      value: `$${calculatedStats.totalAnnualIncome.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })}`,
      change:
        calculatedStats.incomeChange !== 0
          ? `${
              calculatedStats.incomeChange >= 0 ? "+" : ""
            }${calculatedStats.incomeChange.toFixed(1)}%`
          : null,
      trend: calculatedStats.incomeChange >= 0 ? "up" : "down",
      icon: DollarSign,
      description: `From ${calculatedStats.holdingCount} holdings`,
    },
    {
      title: "Stocks Value",
      value: `$${calculatedStats.totalValue.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })}`,
      change: `${
        calculatedStats.totalGainLossPercent >= 0 ? "+" : ""
      }${calculatedStats.totalGainLossPercent.toFixed(1)}%`,
      trend: calculatedStats.totalGainLossPercent >= 0 ? "up" : "down",
      icon: PiggyBank,
      description: `${
        calculatedStats.totalGainLossPercent >= 0 ? "Gain" : "Loss"
      }: $${Math.abs(calculatedStats.totalGainLoss).toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })}`,
    },
    {
      title: "Cash Balance",
      value: `$${cashBalance.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })}`,
      change: null,
      trend: "neutral",
      icon: Wallet,
      description: `Total: $${totalPortfolioValue.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })}`,
    },
    {
      title: "Avg Yield",
      value: `${calculatedStats.avgYield.toFixed(2)}%`,
      change: null,
      trend: "neutral",
      icon: Percent,
      description: "Weighted average",
    },
    {
      title: "Next Payout",
      value: `$${calculatedStats.nextPayoutAmount.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      change: calculatedStats.nextPayoutDate,
      trend: "neutral",
      icon: Calendar,
      description:
        calculatedStats.daysUntilPayout > 0
          ? `In ${calculatedStats.daysUntilPayout} day${
              calculatedStats.daysUntilPayout === 1 ? "" : "s"
            }`
          : calculatedStats.nextPayoutDate !== "N/A"
          ? "Today!"
          : "No upcoming",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.title} className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="flex items-center gap-1 text-xs">
                {stat.change && stat.trend === "up" && (
                  <TrendingUp className="h-3 w-3 text-green-600" />
                )}
                {stat.change && stat.trend === "down" && (
                  <TrendingDown className="h-3 w-3 text-red-600" />
                )}
                {stat.change && (
                  <span
                    className={
                      stat.trend === "up"
                        ? "text-green-600"
                        : stat.trend === "down"
                        ? "text-red-600"
                        : "text-muted-foreground"
                    }
                  >
                    {stat.change}
                  </span>
                )}
                {stat.change && stat.description && (
                  <span className="text-muted-foreground">•</span>
                )}
                <span className="text-muted-foreground">
                  {stat.description}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Monthly Dividend Income
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={portfolio.incomeData}>
                  <defs>
                    <linearGradient
                      id="incomeGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#e05090" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#e05090" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `$${value}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number) => [
                      `$${value.toLocaleString()}`,
                      "Income",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="income"
                    stroke="#e05090"
                    strokeWidth={2}
                    fill="url(#incomeGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Sector Allocation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={portfolio.sectorData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {portfolio.sectorData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number) => [`${value}%`, "Allocation"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {portfolio.sectorData.map((sector) => (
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
                  <span className="font-medium">{sector.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

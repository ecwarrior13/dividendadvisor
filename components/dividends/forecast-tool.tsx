"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Calculator, Target, Zap } from "lucide-react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
  BarChart,
  Legend,
} from "recharts";
import { Portfolio } from "@/lib/sample-data/portfolio-data";

export function ForecastTool({ portfolio }: { portfolio: Portfolio }) {
  const [dividendGrowth, setDividendGrowth] = useState(7);
  const [monthlyContribution, setMonthlyContribution] = useState(500);
  const [drip, setDrip] = useState(true);

  const currentAnnualIncome = 4915;
  const currentPortfolioValue = 127450;
  const avgYield = 3.86;

  const generateForecast = () => {
    const years = [];
    let portfolioValue = currentPortfolioValue;
    let annualIncome = currentAnnualIncome;

    for (let year = 0; year <= 10; year++) {
      const yearData = {
        year: 2025 + year,
        portfolioValue: Math.round(portfolioValue),
        annualIncome: Math.round(annualIncome),
        monthlyIncome: Math.round(annualIncome / 12),
        cumulativeIncome: 0,
      };

      years.push(yearData);

      // Apply growth
      const yearlyContribution = monthlyContribution * 12;
      const dividendReinvestment = drip ? annualIncome : 0;

      portfolioValue =
        portfolioValue * 1.05 + yearlyContribution + dividendReinvestment;
      annualIncome =
        portfolioValue * (avgYield / 100) * (1 + dividendGrowth / 100);
    }

    // Calculate cumulative income
    let cumulative = 0;
    years.forEach((y) => {
      cumulative += y.annualIncome;
      y.cumulativeIncome = cumulative;
    });

    return years;
  };

  const forecast = generateForecast();
  const year10Data = forecast[10];
  const incomeMultiplier = (
    year10Data.annualIncome / currentAnnualIncome
  ).toFixed(1);

  const milestones = [
    {
      target: 500,
      label: "$500/mo",
      achieved: forecast.findIndex((y) => y.monthlyIncome >= 500),
      icon: Target,
    },
    {
      target: 1000,
      label: "$1,000/mo",
      achieved: forecast.findIndex((y) => y.monthlyIncome >= 1000),
      icon: Zap,
    },
    {
      target: 2000,
      label: "$2,000/mo",
      achieved: forecast.findIndex((y) => y.monthlyIncome >= 2000),
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-primary" />
              Forecast Settings
            </CardTitle>
            <CardDescription>
              Adjust assumptions to see your projected income
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Dividend Growth Rate</Label>
                <Badge variant="outline" className="font-mono">
                  {dividendGrowth}%
                </Badge>
              </div>
              <Slider
                value={[dividendGrowth]}
                onValueChange={(v) => setDividendGrowth(v[0])}
                min={0}
                max={15}
                step={0.5}
              />
              <p className="text-xs text-muted-foreground">
                Historical S&P 500 dividend growth: ~6-7%
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Monthly Contribution</Label>
                <Badge variant="outline" className="font-mono">
                  ${monthlyContribution}
                </Badge>
              </div>
              <Slider
                value={[monthlyContribution]}
                onValueChange={(v) => setMonthlyContribution(v[0])}
                min={0}
                max={2000}
                step={50}
              />
              <p className="text-xs text-muted-foreground">
                ${(monthlyContribution * 12).toLocaleString()} per year
              </p>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
              <div>
                <Label className="text-sm font-medium">DRIP Enabled</Label>
                <p className="text-xs text-muted-foreground">
                  Reinvest dividends
                </p>
              </div>
              <button
                onClick={() => setDrip(!drip)}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  drip ? "bg-primary" : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    drip ? "translate-x-5" : ""
                  }`}
                />
              </button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader>
            <CardTitle>10-Year Income Projection</CardTitle>
            <CardDescription>
              Based on current settings and market assumptions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecast}>
                  <defs>
                    <linearGradient
                      id="incomeProjection"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="year"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "2px solid #22c55e",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number) => [
                      `$${value.toLocaleString()}`,
                      "Annual Income",
                    ]}
                    labelFormatter={(label) => `Year ${label}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="annualIncome"
                    stroke="#22c55e"
                    strokeWidth={2}
                    fill="url(#incomeProjection)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm">
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">
              Year 10 Annual Income
            </div>
            <div className="mt-1 text-3xl font-bold text-green-600">
              ${year10Data.annualIncome.toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {incomeMultiplier}x current income
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">
              Year 10 Monthly Income
            </div>
            <div className="mt-1 text-3xl font-bold text-green-600">
              ${year10Data.monthlyIncome.toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Passive income per month
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">
              Year 10 Portfolio Value
            </div>
            <div className="mt-1 text-3xl font-bold">
              ${year10Data.portfolioValue.toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Projected total value
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">
              Total Dividends Earned
            </div>
            <div className="mt-1 text-3xl font-bold text-green-600">
              ${year10Data.cumulativeIncome.toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Over 10 years
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Income Milestones</CardTitle>
            <CardDescription>
              When will you hit these passive income goals?
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {milestones.map((milestone) => (
                <div
                  key={milestone.target}
                  className={`flex items-center justify-between rounded-lg p-4 ${
                    milestone.achieved >= 0 && milestone.achieved <= 10
                      ? "bg-green-50 border-2 border-green-200"
                      : "bg-muted/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`rounded-lg p-2 ${
                        milestone.achieved >= 0 && milestone.achieved <= 10
                          ? "bg-green-100"
                          : "bg-muted"
                      }`}
                    >
                      <milestone.icon
                        className={`h-5 w-5 ${
                          milestone.achieved >= 0 && milestone.achieved <= 10
                            ? "text-green-600"
                            : "text-muted-foreground"
                        }`}
                      />
                    </div>
                    <div>
                      <div className="font-medium">{milestone.label}</div>
                      <div className="text-sm text-muted-foreground">
                        Monthly passive income
                      </div>
                    </div>
                  </div>
                  <Badge
                    variant={
                      milestone.achieved >= 0 && milestone.achieved <= 10
                        ? "default"
                        : "secondary"
                    }
                  >
                    {milestone.achieved >= 0 && milestone.achieved <= 10
                      ? `Year ${2025 + milestone.achieved}`
                      : "10+ years"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Year-by-Year Breakdown</CardTitle>
            <CardDescription>Portfolio value vs annual income</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={forecast}>
                  <XAxis
                    dataKey="year"
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "2px solid #e05090",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number, name: string) => [
                      `$${value.toLocaleString()}`,
                      name === "portfolioValue" ? "Portfolio" : "Income",
                    ]}
                  />
                  <Legend />
                  <Bar
                    yAxisId="left"
                    dataKey="portfolioValue"
                    fill="#e05090"
                    radius={[4, 4, 0, 0]}
                    name="Portfolio Value"
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="annualIncome"
                    fill="#22c55e"
                    radius={[4, 4, 0, 0]}
                    name="Annual Income"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

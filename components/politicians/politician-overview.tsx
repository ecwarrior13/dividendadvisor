"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowUpIcon,
  ArrowDownIcon,
  TrendingUp,
  DollarSign,
  Package,
  Calendar,
  FileText,
  Clock,
} from "lucide-react";
import {
  Bar,
  BarChart,
  Pie,
  PieChart,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PoliticianPortfolio } from "@/lib/types/congress";

type PoliticianOverviewProps = {
  politician: PoliticianPortfolio;
};

export function PoliticianOverview({ politician }: PoliticianOverviewProps) {
  const isPositiveGain = politician.stats.gainLossPercent.startsWith("+");

  // Prepare holdings chart data (top 10 by value)
  const holdingsChartData = politician.holdings.slice(0, 10).map((h) => ({
    symbol: h.symbol,
    value: h.value,
    gainLoss: h.gainLoss,
  }));

  return (
    <div className="space-y-6">
      {/* Politician Info Card */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl">{politician.name}</CardTitle>
              <CardDescription className="mt-2 flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    politician.party === "D"
                      ? "default"
                      : politician.party === "R"
                      ? "destructive"
                      : "secondary"
                  }
                  className={
                    politician.party === "D"
                      ? "bg-blue-600"
                      : politician.party === "R"
                      ? "bg-red-600"
                      : "bg-purple-600"
                  }
                >
                  {politician.partyFull}
                </Badge>
                <span className="text-muted-foreground">
                  {politician.chamber}
                  {politician.state && ` • ${politician.state}`}
                </span>
              </CardDescription>
            </div>
            {politician.stats.avgReportingGap !== null && (
              <div className="text-right">
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  Avg. Reporting Gap
                </div>
                <div className="text-lg font-semibold">
                  {politician.stats.avgReportingGap} days
                </div>
              </div>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Est. Portfolio Value
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {politician.stats.totalValue}
            </div>
            <div
              className={`flex items-center text-xs ${
                isPositiveGain ? "text-green-600" : "text-red-600"
              }`}
            >
              {isPositiveGain ? (
                <ArrowUpIcon className="mr-1 h-3 w-3" />
              ) : (
                <ArrowDownIcon className="mr-1 h-3 w-3" />
              )}
              {politician.stats.gainLossPercent} estimated
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Est. Gain/Loss
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                isPositiveGain ? "text-green-600" : "text-red-600"
              }`}
            >
              {politician.stats.totalGainLoss}
            </div>
            <p className="text-xs text-muted-foreground">
              Based on disclosed trades
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Holdings</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {politician.stats.numberOfHoldings}
            </div>
            <p className="text-xs text-muted-foreground">Active positions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Transactions
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {politician.stats.totalTransactions}
            </div>
            <p className="text-xs text-muted-foreground">
              Last: {politician.stats.lastTransactionDate}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Holdings Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Top Holdings by Value</CardTitle>
            <CardDescription>Estimated portfolio composition</CardDescription>
          </CardHeader>
          <CardContent>
            {holdingsChartData.length > 0 ? (
              <ChartContainer
                config={{
                  value: {
                    label: "Value",
                    color: "hsl(var(--chart-1))",
                  },
                }}
                className="h-[300px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={holdingsChartData} layout="vertical">
                    <XAxis
                      type="number"
                      tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                    />
                    <YAxis type="category" dataKey="symbol" width={60} />
                    <Tooltip
                      formatter={(value: number) => [
                        `$${value.toLocaleString()}`,
                        "Value",
                      ]}
                    />
                    <Bar dataKey="value" fill="#e05090" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No holdings data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sector Allocation Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Sector Allocation</CardTitle>
            <CardDescription>Portfolio distribution by sector</CardDescription>
          </CardHeader>
          <CardContent>
            {politician.sectorData.length > 0 ? (
              <ChartContainer
                config={{
                  value: {
                    label: "Allocation",
                    color: "hsl(var(--chart-1))",
                  },
                }}
                className="h-[300px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={politician.sectorData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      innerRadius={40}
                    >
                      {politician.sectorData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => [`${value}%`, "Allocation"]}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No sector data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Holdings Table */}
      <Card>
        <CardHeader>
          <CardTitle>Portfolio Holdings</CardTitle>
          <CardDescription>
            Estimated positions based on disclosed transactions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {politician.holdings.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Sector</TableHead>
                  <TableHead className="text-right">Est. Shares</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                  <TableHead className="text-right">Gain/Loss</TableHead>
                  <TableHead className="text-right">Last Trade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {politician.holdings.map((holding) => (
                  <TableRow key={holding.symbol}>
                    <TableCell className="font-medium">
                      {holding.symbol}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {holding.name}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{holding.sector}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      ~{holding.shares.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      ${holding.currentPrice.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      ${holding.value.toLocaleString()}
                    </TableCell>
                    <TableCell
                      className={`text-right ${
                        holding.gainLoss >= 0
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {holding.gainLoss >= 0 ? "+" : ""}$
                      {holding.gainLoss.toLocaleString()}
                      <span className="text-xs ml-1">
                        ({holding.gainLossPercent >= 0 ? "+" : ""}
                        {holding.gainLossPercent.toFixed(1)}%)
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-col items-end">
                        <Badge
                          variant={
                            holding.transactionType === "BUY"
                              ? "default"
                              : "destructive"
                          }
                          className="text-xs"
                        >
                          {holding.transactionType}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(
                            holding.lastTransaction
                          ).toLocaleDateString()}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No holdings found for this member
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Latest disclosed stock trades</CardDescription>
        </CardHeader>
        <CardContent>
          {politician.recentTransactions.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount Range</TableHead>
                  <TableHead className="text-right">Disclosure Gap</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {politician.recentTransactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      {new Date(transaction.date).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="font-medium">
                      {transaction.symbol}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {transaction.name}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          transaction.type === "BUY"
                            ? "default"
                            : transaction.type === "SELL"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {transaction.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {transaction.amount}
                    </TableCell>
                    <TableCell className="text-right">
                      {transaction.reportingGap !== null ? (
                        <span
                          className={
                            transaction.reportingGap > 45
                              ? "text-yellow-600"
                              : ""
                          }
                        >
                          {transaction.reportingGap} days
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No transactions found for this member
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

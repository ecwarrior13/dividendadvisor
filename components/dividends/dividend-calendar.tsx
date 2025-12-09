"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Portfolio } from "@/lib/sample-data/portfolio-data";

export function DividendCalendar({ portfolio }: { portfolio: Portfolio }) {
  const [currentMonth, setCurrentMonth] = useState(new Date(2025, 11, 1)); // December 2025

  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  ).getDate();

  const firstDayOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  ).getDay();

  const monthName = currentMonth.toLocaleString("default", {
    month: "long",
    year: "numeric",
  });

  const getDividendsForDay = (day: number) => {
    return portfolio.dividendEvents.filter((event) => event.date === day);
  };

  const monthTotal = portfolio.dividendEvents
    .filter((e) => e.type === "payment")
    .reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2 shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Dividend Calendar</CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() =>
                  setCurrentMonth(
                    new Date(
                      currentMonth.getFullYear(),
                      currentMonth.getMonth() - 1
                    )
                  )
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[140px] text-center font-medium">
                {monthName}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() =>
                  setCurrentMonth(
                    new Date(
                      currentMonth.getFullYear(),
                      currentMonth.getMonth() + 1
                    )
                  )
                }
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-green-500" />
              <span>Payment Date</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-primary" />
              <span>Ex-Dividend Date</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="p-2 text-center text-sm font-medium text-muted-foreground"
              >
                {day}
              </div>
            ))}

            {Array.from({ length: firstDayOfMonth }).map((_, index) => (
              <div key={`empty-${index}`} className="aspect-square p-1" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, index) => {
              const day = index + 1;
              const dividends = getDividendsForDay(day);
              const hasPayment = dividends.some((d) => d.type === "payment");
              const hasExDiv = dividends.some((d) => d.type === "ex-dividend");
              const totalForDay = dividends
                .filter((d) => d.type === "payment")
                .reduce((sum, d) => sum + d.amount, 0);

              return (
                <div
                  key={day}
                  className={`aspect-square rounded-lg border-2 p-1 text-sm transition-colors ${
                    dividends.length > 0
                      ? "border-primary bg-primary/5 hover:bg-primary/10"
                      : "border-transparent hover:bg-muted/50"
                  }`}
                >
                  <div className="flex h-full flex-col">
                    <span
                      className={`text-xs ${
                        dividends.length > 0 ? "font-bold" : ""
                      }`}
                    >
                      {day}
                    </span>
                    {dividends.length > 0 && (
                      <div className="mt-auto space-y-0.5">
                        {dividends.map((div, i) => (
                          <div
                            key={i}
                            className={`rounded px-1 py-0.5 text-[10px] font-medium ${
                              div.type === "payment"
                                ? "bg-green-100 text-green-700"
                                : "bg-primary/20 text-primary"
                            }`}
                          >
                            {div.symbol}
                          </div>
                        ))}
                        {hasPayment && (
                          <div className="text-[10px] font-bold text-green-600">
                            +${totalForDay.toFixed(0)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Monthly Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Expected Income</span>
              <span className="text-2xl font-bold text-green-600">
                ${monthTotal.toFixed(2)}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Payment Events</span>
              <Badge variant="secondary">
                {
                  portfolio.dividendEvents.filter((e) => e.type === "payment")
                    .length
                }
              </Badge>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Ex-Dividend Dates</span>
              <Badge variant="secondary">
                {
                  portfolio.dividendEvents.filter(
                    (e) => e.type === "ex-dividend"
                  ).length
                }
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Upcoming Payouts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {portfolio.upcomingPayouts.map((payout) => (
              <div
                key={payout.symbol}
                className="flex items-center justify-between rounded-lg bg-muted/50 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">
                    {payout.symbol.slice(0, 2)}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{payout.symbol}</div>
                    <div className="text-xs text-muted-foreground">
                      {payout.date}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium text-green-600">
                    +${payout.amount.toFixed(2)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {payout.shares} shares
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Year Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-2">
              {portfolio.monthlyTotals.map((m, i) => (
                <div
                  key={m.month}
                  className={`rounded-lg p-2 text-center ${
                    i === 11
                      ? "bg-primary/10 ring-2 ring-primary"
                      : "bg-muted/50"
                  }`}
                >
                  <div className="text-xs text-muted-foreground">{m.month}</div>
                  <div className="text-xs font-bold">${m.amount}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t pt-4">
              <span className="text-sm text-muted-foreground">YTD Total</span>
              <span className="font-bold text-green-600">
                $
                {portfolio.monthlyTotals
                  .reduce((sum, m) => sum + m.amount, 0)
                  .toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Loader2,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

type InvestmentStyle = {
  id: string;
  name: string;
  description: string;
  focus: string[];
};

const investmentStyles: InvestmentStyle[] = [
  {
    id: "buffett",
    name: "Warren Buffett",
    description:
      "Value investing with focus on moats and long-term competitive advantages",
    focus: [
      "Strong fundamentals",
      "Economic moats",
      "Consistent earnings",
      "Quality management",
    ],
  },
  {
    id: "woods",
    name: "Cathie Wood",
    description: "Disruptive innovation and high-growth technology investments",
    focus: [
      "Innovation potential",
      "Market disruption",
      "Exponential growth",
      "Future trends",
    ],
  },
  {
    id: "aggressive",
    name: "Aggressive Growth",
    description: "High-risk, high-reward growth opportunities with momentum",
    focus: [
      "Revenue growth",
      "Market share gains",
      "Momentum indicators",
      "Risk tolerance",
    ],
  },
  {
    id: "dividend",
    name: "Dividend Aristocrat",
    description: "Income-focused strategy with consistent dividend growth",
    focus: [
      "Dividend history",
      "Payout sustainability",
      "Yield quality",
      "Income stability",
    ],
  },
  {
    id: "graham",
    name: "Benjamin Graham",
    description: "Deep value investing with margin of safety principles",
    focus: [
      "Price to book",
      "Earnings stability",
      "Margin of safety",
      "Asset value",
    ],
  },
];

type AnalysisResult = {
  ticker: string;
  style: string;
  overallScore: number;
  recommendation: "Strong Buy" | "Buy" | "Hold" | "Sell" | "Strong Sell";
  confidence: number;
  keyInsights: string[];
  risks: string[];
  opportunities: string[];
  metrics: {
    valuation: number;
    growth: number;
    quality: number;
    momentum: number;
  };
  targetPrice: number;
  currentPrice: number;
  timeframe: string;
};

const sampleAnalyses: Record<string, Record<string, AnalysisResult>> = {
  AAPL: {
    buffett: {
      ticker: "AAPL",
      style: "Warren Buffett",
      overallScore: 87,
      recommendation: "Buy",
      confidence: 92,
      keyInsights: [
        "Exceptional brand loyalty creates a powerful economic moat",
        "Services segment provides recurring revenue with high margins",
        "Strong balance sheet with $165B in cash enables strategic flexibility",
        "Consistent buyback program demonstrates management's commitment to shareholders",
      ],
      risks: [
        "iPhone dependency remains significant at 52% of revenue",
        "Regulatory scrutiny in EU and US could impact App Store revenue",
        "China geopolitical tensions pose supply chain and market risks",
      ],
      opportunities: [
        "Vision Pro represents new product category with long-term potential",
        "Services growth trajectory suggests 20%+ margins sustainable",
        "AI integration across product lineup could drive upgrade cycles",
      ],
      metrics: {
        valuation: 75,
        growth: 82,
        quality: 95,
        momentum: 88,
      },
      targetPrice: 245,
      currentPrice: 195.71,
      timeframe: "12-18 months",
    },
    woods: {
      ticker: "AAPL",
      style: "Cathie Wood",
      overallScore: 68,
      recommendation: "Hold",
      confidence: 78,
      keyInsights: [
        "Vision Pro shows potential for AR/VR disruption but adoption unclear",
        "AI capabilities lag behind pure-play AI companies",
        "Hardware business less disruptive compared to software-first models",
        "Innovation pace has slowed relative to emerging tech leaders",
      ],
      risks: [
        "Limited exposure to cutting-edge AI and automation trends",
        "Hardware-centric model less scalable than software platforms",
        "Market saturation in developed markets limits growth potential",
      ],
      opportunities: [
        "Potential autonomous vehicle project could be transformative",
        "Health tech integration via Apple Watch has long-term potential",
        "Platform lock-in enables easier adoption of disruptive services",
      ],
      metrics: {
        valuation: 65,
        growth: 68,
        quality: 88,
        momentum: 72,
      },
      targetPrice: 185,
      currentPrice: 195.71,
      timeframe: "12 months",
    },
    aggressive: {
      ticker: "AAPL",
      style: "Aggressive Growth",
      overallScore: 79,
      recommendation: "Buy",
      confidence: 85,
      keyInsights: [
        "Strong momentum with 52-week high near current levels",
        "AI iPhone cycle expected to drive upgrade supercycle in 2024-2025",
        "Services revenue growing 15%+ annually with expanding margins",
        "Technical indicators show bullish pattern formation",
      ],
      risks: [
        "Valuation stretched at 30x P/E vs historical average of 25x",
        "Growth rate decelerating compared to other mega-cap tech",
        "Market leadership rotation could impact near-term performance",
      ],
      opportunities: [
        "AI partnerships and on-device AI could accelerate iPhone upgrades",
        "India market expansion showing 30%+ growth trajectory",
        "Wearables category still in early innings of penetration",
      ],
      metrics: {
        valuation: 72,
        growth: 85,
        quality: 90,
        momentum: 92,
      },
      targetPrice: 230,
      currentPrice: 195.71,
      timeframe: "6-12 months",
    },
  },
  TSLA: {
    buffett: {
      ticker: "TSLA",
      style: "Warren Buffett",
      overallScore: 42,
      recommendation: "Sell",
      confidence: 88,
      keyInsights: [
        "Lacks predictable earnings consistency required for value investing",
        "High valuation multiples inconsistent with margin of safety principles",
        "Capital-intensive business model limits long-term return potential",
        "Management style and governance raise concerns about stability",
      ],
      risks: [
        "Intense competition eroding market share and pricing power",
        "Automotive margins under pressure from price cuts",
        "Execution risk on Full Self-Driving promises creates liability",
      ],
      opportunities: [
        "Energy storage business could become significant profit driver",
        "Manufacturing efficiency improvements may expand margins",
        "Brand strength in EVs provides some competitive advantage",
      ],
      metrics: {
        valuation: 25,
        growth: 55,
        quality: 48,
        momentum: 38,
      },
      targetPrice: 145,
      currentPrice: 242.84,
      timeframe: "12 months",
    },
    woods: {
      ticker: "TSLA",
      style: "Cathie Wood",
      overallScore: 94,
      recommendation: "Strong Buy",
      confidence: 91,
      keyInsights: [
        "Market leader in autonomous driving technology with years of data advantage",
        "Robotaxi network could generate $1T+ in value if fully realized",
        "Energy business positions Tesla as renewable energy infrastructure play",
        "Manufacturing innovation (Gigacasting, 4680 cells) creates cost advantages",
      ],
      risks: [
        "Regulatory approval timeline for Full Self-Driving uncertain",
        "Competition intensifying from both legacy and new EV makers",
        "Key person risk with Elon Musk's divided attention",
      ],
      opportunities: [
        "FSD licensing to other automakers could become high-margin revenue stream",
        "Optimus humanoid robot represents trillion-dollar market opportunity",
        "Energy storage growing 100%+ annually with superior economics",
      ],
      metrics: {
        valuation: 85,
        growth: 98,
        quality: 92,
        momentum: 95,
      },
      targetPrice: 480,
      currentPrice: 242.84,
      timeframe: "24-36 months",
    },
    aggressive: {
      ticker: "TSLA",
      style: "Aggressive Growth",
      overallScore: 82,
      recommendation: "Buy",
      confidence: 80,
      keyInsights: [
        "Strong delivery growth expected in 2024 with new models launching",
        "Cybertruck ramp could add significant revenue and margin upside",
        "Technical breakout above $250 would trigger momentum buying",
        "Short interest decline suggests reduced selling pressure",
      ],
      risks: [
        "High volatility makes position sizing difficult",
        "Macro headwinds in China could impact volume growth",
        "Margin compression from price competition remains concern",
      ],
      opportunities: [
        "Model 2 launch at $25K price point opens mass market",
        "FSD subscription attach rate improving with v12 release",
        "Solar and battery storage provide diversification from auto cyclicality",
      ],
      metrics: {
        valuation: 68,
        growth: 88,
        quality: 78,
        momentum: 85,
      },
      targetPrice: 320,
      currentPrice: 242.84,
      timeframe: "9-12 months",
    },
  },
};

export function StockResearcher() {
  const [ticker, setTicker] = useState("");
  const [selectedStyle, setSelectedStyle] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  const handleAnalyze = async () => {
    if (!ticker || !selectedStyle) return;

    setIsAnalyzing(true);
    setAnalysis(null);

    // Simulate API call
    setTimeout(() => {
      const upperTicker = ticker.toUpperCase();
      const result =
        sampleAnalyses[upperTicker]?.[selectedStyle] ||
        generateDefaultAnalysis(upperTicker, selectedStyle);
      setAnalysis(result);
      setIsAnalyzing(false);
    }, 2000);
  };

  const generateDefaultAnalysis = (
    ticker: string,
    style: string
  ): AnalysisResult => {
    return {
      ticker,
      style: investmentStyles.find((s) => s.id === style)?.name || style,
      overallScore: 65,
      recommendation: "Hold",
      confidence: 70,
      keyInsights: [
        "Analysis based on general market conditions and sector trends",
        "Company shows moderate fundamentals relative to industry peers",
        "Consider conducting deeper due diligence before investing",
      ],
      risks: [
        "Limited data available for comprehensive analysis",
        "Market volatility may impact short-term performance",
      ],
      opportunities: ["Sector tailwinds could benefit company positioning"],
      metrics: {
        valuation: 65,
        growth: 65,
        quality: 65,
        momentum: 65,
      },
      targetPrice: 0,
      currentPrice: 0,
      timeframe: "12 months",
    };
  };

  const getRecommendationColor = (rec: string) => {
    switch (rec) {
      case "Strong Buy":
        return "bg-green-500";
      case "Buy":
        return "bg-green-400";
      case "Hold":
        return "bg-yellow-500";
      case "Sell":
        return "bg-orange-500";
      case "Strong Sell":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">AI Research Agent</CardTitle>
          <CardDescription>
            Analyze stocks through the lens of legendary investors and different
            investment strategies
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="ticker">Stock Ticker</Label>
              <Input
                id="ticker"
                placeholder="e.g., AAPL, TSLA, MSFT"
                value={ticker}
                onChange={(e) => setTicker(e.target.value.toUpperCase())}
                className="uppercase"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="style">Investment Style</Label>
              <Select value={selectedStyle} onValueChange={setSelectedStyle}>
                <SelectTrigger id="style">
                  <SelectValue placeholder="Select an analyst" />
                </SelectTrigger>
                <SelectContent>
                  {investmentStyles.map((style) => (
                    <SelectItem key={style.id} value={style.id}>
                      {style.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleAnalyze}
                disabled={!ticker || !selectedStyle || isAnalyzing}
                className="w-full"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Analyze
                  </>
                )}
              </Button>
            </div>
          </div>

          {selectedStyle && (
            <div className="rounded-lg border bg-muted/50 p-4">
              <h4 className="font-semibold mb-2">
                {investmentStyles.find((s) => s.id === selectedStyle)?.name}{" "}
                Approach
              </h4>
              <p className="text-sm text-muted-foreground mb-3">
                {
                  investmentStyles.find((s) => s.id === selectedStyle)
                    ?.description
                }
              </p>
              <div className="flex flex-wrap gap-2">
                {investmentStyles
                  .find((s) => s.id === selectedStyle)
                  ?.focus.map((item) => (
                    <Badge key={item} variant="secondary">
                      {item}
                    </Badge>
                  ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {analysis && (
        <div className="space-y-6">
          {/* Overall Assessment */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-2xl">
                    {analysis.ticker} Analysis
                    <span className="text-muted-foreground text-lg ml-2">
                      via {analysis.style}
                    </span>
                  </CardTitle>
                  <CardDescription>
                    Deep research analysis with investment recommendations
                  </CardDescription>
                </div>
                <Badge
                  className={`${getRecommendationColor(
                    analysis.recommendation
                  )} text-white text-lg px-4 py-2`}
                >
                  {analysis.recommendation}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <Label className="text-muted-foreground">Overall Score</Label>
                  <div
                    className={`text-4xl font-bold ${getScoreColor(
                      analysis.overallScore
                    )}`}
                  >
                    {analysis.overallScore}/100
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">
                    Confidence Level
                  </Label>
                  <div className="text-4xl font-bold text-primary">
                    {analysis.confidence}%
                  </div>
                </div>
                {analysis.currentPrice > 0 && (
                  <div>
                    <Label className="text-muted-foreground">
                      Upside Potential
                    </Label>
                    <div className="flex items-center gap-2">
                      <div className="text-4xl font-bold text-green-600">
                        {(
                          ((analysis.targetPrice - analysis.currentPrice) /
                            analysis.currentPrice) *
                          100
                        ).toFixed(1)}
                        %
                      </div>
                      <TrendingUp className="h-6 w-6 text-green-600" />
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Target: ${analysis.targetPrice} ({analysis.timeframe})
                    </div>
                  </div>
                )}
              </div>

              <div>
                <Label className="mb-3 block">Investment Metrics</Label>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">Valuation</span>
                      <span
                        className={`text-sm font-semibold ${getScoreColor(
                          analysis.metrics.valuation
                        )}`}
                      >
                        {analysis.metrics.valuation}/100
                      </span>
                    </div>
                    <Progress
                      value={analysis.metrics.valuation}
                      className="h-2"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">Growth Potential</span>
                      <span
                        className={`text-sm font-semibold ${getScoreColor(
                          analysis.metrics.growth
                        )}`}
                      >
                        {analysis.metrics.growth}/100
                      </span>
                    </div>
                    <Progress value={analysis.metrics.growth} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">Quality</span>
                      <span
                        className={`text-sm font-semibold ${getScoreColor(
                          analysis.metrics.quality
                        )}`}
                      >
                        {analysis.metrics.quality}/100
                      </span>
                    </div>
                    <Progress
                      value={analysis.metrics.quality}
                      className="h-2"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">Momentum</span>
                      <span
                        className={`text-sm font-semibold ${getScoreColor(
                          analysis.metrics.momentum
                        )}`}
                      >
                        {analysis.metrics.momentum}/100
                      </span>
                    </div>
                    <Progress
                      value={analysis.metrics.momentum}
                      className="h-2"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Key Insights */}
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-blue-500" />
                  Key Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {analysis.keyInsights.map((insight, idx) => (
                    <li key={idx} className="text-sm flex gap-2">
                      <span className="text-blue-500 font-bold">•</span>
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  Risk Factors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {analysis.risks.map((risk, idx) => (
                    <li key={idx} className="text-sm flex gap-2">
                      <span className="text-red-500 font-bold">•</span>
                      <span>{risk}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-500" />
                  Opportunities
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {analysis.opportunities.map((opp, idx) => (
                    <li key={idx} className="text-sm flex gap-2">
                      <span className="text-green-500 font-bold">•</span>
                      <span>{opp}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

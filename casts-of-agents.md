Cast of Agents (Who’s involved?)

Think of it like a little investment committee:

Intake & Goal Planner Agent

Reads: portfolio goal, time horizon, risk tolerance, constraints.

Validates inputs: “starting_cash = 5,000; monthly_deposit = 300; allowed_tickers = […]”

Outputs a planning brief:

Strategy type: “Dividend Growth, moderate risk”

Target number of positions

Max % per position

Sector/industry preferences or caps

Data & Metrics Agent

Responsible only for facts & numbers.

For each allowed ticker, fetches/derives:

Price, market cap

Dividend yield, payout ratio, dividend history

Revenue/earnings growth, EPS estimates

Volatility/beta, sector, etc.

Writes a clean metrics table for all tickers + current holdings.

Strategy Analyst Agent(s) (goal-specific)
You can have one per style, all reading from the same data:

Dividend Growth Analyst

Aggressive Growth Analyst

Value Analyst
Each one:

Scores each ticker based on its own philosophy.

For your current portfolio:

Flags overweights/underweights.

Suggests “tilt more toward X, less of Y.”

Outputs a ranked list of tickers + notes:

“Top candidates: SCHD, AXP, TROW…”

“Avoid / de-prioritize: XYZ (payout too high, slowing growth…)”

Risk & Concentration Agent

Looks at current holdings + candidate list:

Sector concentration

Single-stock concentration

Correlation / overlapping factors if you want to get fancy later

Enforces portfolio rules:

“Max 15% in any single stock”

“Max 25% in any single sector”

Returns constraints & adjustments:

“Reduce NVDA buys this month, already at 18%”

“Add a non-tech name like AXP or JPM”

Allocation & Trade Construction Agent

This is the “what to actually buy” agent.

Inputs:

Ranked tickers from Strategy Agent

Risk constraints from Risk Agent

Available cash this period (starting_cash or monthly_deposit)

Whether fractional shares are allowed

Outputs:

Exact share counts per ticker

Total cost and cash left unallocated

Position % after trades

Explainer & Summary Agent

Final “client-facing” voice.

Takes all the internal reasoning + numbers and turns into:

Simple explanation of what to buy and why

How it aligns with:

Goal (e.g., dividend growth)

Risk profile

Existing holdings

Short risk notes and next-steps.

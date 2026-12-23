window.AMP_PROMPTS = [
  // ---- FREE STARTER PROMPTS (4) ----
  {
    id: "free-sub-audit",
    category: "Bills & Subscriptions",
    title: "10-Minute Bank CSV Subscription Leak Audit",
    free: true,
    summary: "Paste anonymized transaction lines to uncover hidden recurring charges and price creeps.",
    prompt: "Act as a personal CFO. I will paste 3 months of anonymized bank transactions (merchant name, date, amount). Group all recurring charges, highlight any price increases or duplicate categories (e.g., multiple streaming or cloud apps), rank them by annual cost, and recommend a concrete cancel/downgrade/keep decision for each. Output a clean markdown table plus total annual savings."
  },
  {
    id: "free-bill-negotiator",
    category: "Bills & Subscriptions",
    title: "Internet & Phone Retention Discount Script",
    free: true,
    summary: "Generates a polite, firm 60-second script to cut telecom bills by 15-35%.",
    prompt: "Write a calm, persuasive 60-second phone/chat script to ask my [internet/mobile] provider's retention team for a lower rate. Current bill: $[AMOUNT]/mo. Competitor promo I found: $[COMP_PRICE]/mo. Keep it polite, brief, mention I prefer staying if they can match or apply a loyalty credit, and include 2 fallback responses if the first rep says no."
  },
  {
    id: "free-prompt-formula",
    category: "AI Income & Automation",
    title: "4-Part Agency-Grade Prompt Rewriter",
    free: true,
    summary: "Turn vague requests into crisp, repeatable Role-Context-Constraints-Output prompts.",
    prompt: "Rewrite my rough goal below into a high-precision prompt using 4 labeled sections: Role, Context, Constraints, and Output Format. Remove fluff, specify quality criteria, and ask me up to 3 quick clarifying questions only if essential. Rough goal: [DESCRIBE YOUR TASK]."
  },
  {
    id: "free-payday-map",
    category: "Investing & Tax Prep",
    title: "Zero-Willpower Payday Automation Map",
    free: true,
    summary: "Turn any paycheck into automatic transfers for bills, emergency cash, and index investing.",
    prompt: "Design a fully automated payday routing blueprint for my net monthly income of $[INCOME] with fixed essentials of $[ESSENTIALS] and current emergency fund of $[SAVINGS]. Use separate buckets (Checking, High-Yield Savings, Low-Cost Index Brokerage, Guilt-Free Spending) with exact dollar amounts, transfer days after payday, and simple safeguards against overdrafts. Educational only, not financial advice."
  },

  // ---- PRO VAULT PROMPTS (20) ----
  {
    id: "pro-cancel-email",
    category: "Bills & Subscriptions",
    title: "Hard-to-Cancel Membership Email Notice",
    free: false,
    summary: "Paper-trail cancellation notice that prevents accidental renewal charges.",
    prompt: "Draft a concise, legally clear cancellation email for [SERVICE NAME] (Account/Email: [EMAIL], Plan: [PLAN], Renewal Date: [DATE]). Request written confirmation of cancellation, cessation of recurring billing, and removal of stored payment details. Keep it under 120 words and professional."
  },
  {
    id: "pro-insurance-shopper",
    category: "Bills & Subscriptions",
    title: "Auto & Renters Insurance Quote Comparator",
    free: false,
    summary: "Spot coverage gaps and inflated deductibles across competing quotes.",
    prompt: "Compare these [2-3] insurance quotes side by side. Normalize coverage limits, deductibles, exclusions, and annual premium differences. Flag any hidden traps (like lower liability caps or missing roadside/loss-of-use coverage) and tell me the exact questions to ask each agent before switching."
  },
  {
    id: "pro-price-drop-refund",
    category: "Bills & Subscriptions",
    title: "Post-Purchase Price-Drop Refund Script",
    free: false,
    summary: "Claim credit back when an item drops in price within 14-30 days of purchase.",
    prompt: "Write a polite customer-support chat message requesting a price-adjustment refund for Order #[ORDER_ID] purchased on [DATE] at $[PAID] because the same item is now $[NEW_PRICE]. Note that I'd love to keep the order instead of returning and re-buying."
  },
  {
    id: "pro-annual-vs-monthly",
    category: "Bills & Subscriptions",
    title: "Annual vs Monthly SaaS ROI Evaluator",
    free: false,
    summary: "Decide whether locking in annual billing actually saves money or creates waste.",
    prompt: "Evaluate whether I should switch [SOFTWARE] from $[MONTHLY]/mo to $[ANNUAL]/yr. Calculate effective discount percentage, break-even month, risk if I stop using it in 4 months, and propose a 7-day usage test before committing."
  },
  {
    id: "pro-bank-fee-waiver",
    category: "Bills & Subscriptions",
    title: "Overdraft & Monthly Bank Fee Waiver Script",
    free: false,
    summary: "Recover one-off banking penalties quickly with a polite loyalty angle.",
    prompt: "Write a short, courteous chat script asking my bank to waive a $[FEE] [overdraft/maintenance/late] fee on my account. Mention my on-time history and ask what account tier or auto-transfer rule prevents this fee permanently."
  },
  {
    id: "pro-local-ai-offer",
    category: "AI Income & Automation",
    title: "$500/mo Local Business AI Automation Pitch",
    free: false,
    summary: "Structure a boring, irresistible missed-call + review follow-up retainer offer.",
    prompt: "Help me package a simple $500/month AI automation retainer for [INDUSTRY, e.g., dental clinics, plumbers, salons]. Define 3 tangible deliverables (missed-call SMS reply, automated Google review requests, appointment reminders), the exact ROI math showing how 1-2 saved bookings pay for it, and a 5-sentence cold email pitch with zero hype."
  },
  {
    id: "pro-workflow-spec",
    category: "AI Income & Automation",
    title: "No-Code Automation Architecture Designer",
    free: false,
    summary: "Convert any manual weekly chore into a trigger-action-fallback blueprint.",
    prompt: "Act as an automation architect. Convert this manual workflow into a clean automation spec: [DESCRIBE PROCESS]. Output: Trigger, Required Apps, Step-by-Step Nodes, Error Handling/Fallback, Estimated Weekly Hours Saved, and a 10-minute test checklist."
  },
  {
    id: "pro-micro-saas-mvp",
    category: "AI Income & Automation",
    title: "Weekend Micro-SaaS Scope Cutter",
    free: false,
    summary: "Strip bloat and ship a $9-$29/mo single-button web tool in 48 hours.",
    prompt: "I want to build a tiny micro-SaaS solving: [PAIN POINT] for [AUDIENCE]. Cut the scope to the smallest single-screen MVP shippable in one weekend. Define: 1 core input, 1 high-value output, free vs paid gate, $9/mo vs $49/yr pricing copy, and 5 organic distribution ideas."
  },
  {
    id: "pro-content-repurposer",
    category: "AI Income & Automation",
    title: "1-Script-to-10-Assets Content Repurposer",
    free: false,
    summary: "Turn one long video script into Shorts hooks, X threads, and a newsletter.",
    prompt: "Turn the script below into: (1) 3 punchy 45-second YouTube Shorts scripts with 2-second hooks, (2) 1 crisp 6-tweet X thread, (3) 1 LinkedIn post with a contrarian takeaway, and (4) 1 short email newsletter teaser driving traffic to my free toolkit. Script: [PASTE SCRIPT]."
  },
  {
    id: "pro-email-triage",
    category: "AI Income & Automation",
    title: "3-Label Inbox Zero Filter Rules",
    free: false,
    summary: "Separate Revenue, Action, and Noise emails automatically.",
    prompt: "Create a practical Gmail/Outlook filter rule set using only 3 labels: 1-Revenue, 2-Action, 3-Noise. Provide exact search query operators for newsletters, receipts, client leads, and urgent alerts, plus a 10-minute daily inbox routine."
  },
  {
    id: "pro-client-proposal",
    category: "Career & Negotiation",
    title: "60-Second Pain-Point Freelance Proposal",
    free: false,
    summary: "Double client replies by summarizing their real bottleneck before pitching price.",
    prompt: "Write a sharp, 150-word freelance proposal for this job post: [PASTE JOB POST]. Start by restating the client's exact business bottleneck in one sentence, propose a clear 2-milestone plan, include one proof-of-process question, and end with a low-friction 10-minute call CTA. Avoid generic filler."
  },
  {
    id: "pro-resume-matcher",
    category: "Career & Negotiation",
    title: "ATS Keyword & Impact Resume Rewriter",
    free: false,
    summary: "Align accomplishments to higher-paying roles with quantified bullets.",
    prompt: "Compare my current resume against this target job description. Identify the top 10 missing high-signal keywords, rewrite my 5 weakest bullets using the Action + Metric + Business Impact formula (never invent numbers—use [X] placeholders), and suggest a punchy 2-line summary."
  },
  {
    id: "pro-raise-negotiation",
    category: "Career & Negotiation",
    title: "Data-Backed Salary Raise Memo & Script",
    free: false,
    summary: "Build a crisp business case for a 10-20% compensation adjustment.",
    prompt: "Help me prepare a 1-page raise memo and 3-minute meeting script. Role: [ROLE]. Current pay: $[PAY]. Target pay: $[TARGET]. Key wins over the past 12 months: [LIST 3-4 WINS]. Keep the tone collaborative, tie compensation to market range and future scope, and include a polite response if budget is frozen."
  },
  {
    id: "pro-ai-tutor-feynman",
    category: "Career & Negotiation",
    title: "Feynman AI Tutor for High-Income Skills",
    free: false,
    summary: "Master coding, sales, analytics, or automation 2x faster via active quizzing.",
    prompt: "Act as a strict, encouraging tutor teaching me [SKILL] in 15-minute daily sessions. Start with a plain-English mental model, give me 1 tiny real-world exercise, wait for my answer, grade it honestly, expose gaps, and only advance when I score 8/10+."
  },
  {
    id: "pro-interview-drill",
    category: "Career & Negotiation",
    title: "Tough Behavioral Interview Simulator",
    free: false,
    summary: "Practice STAR answers with brutally honest senior-hiring-manager feedback.",
    prompt: "Run a mock interview for [ROLE]. Ask me 1 realistic behavioral or case question at a time. Wait for my answer, then score it (1-10) on clarity, specificity, business ownership, and conciseness, and rewrite my strongest answer in 90 seconds spoken length."
  },
  {
    id: "pro-fee-audit",
    category: "Investing & Tax Prep",
    title: "Portfolio Expense Ratio & Hidden Fee Audit",
    free: false,
    summary: "Calculate how much 0.75%-1.5% fund fees cost you over 20-30 years.",
    prompt: "Analyze this list of funds/accounts with balances and expense ratios: [PASTE LIST]. Calculate my weighted average annual fee in percent and dollars, estimate the 20-year compounded fee drag at a 7% gross return, and explain the general tradeoffs of low-cost broad index funds. Educational only, not financial advice."
  },
  {
    id: "pro-tax-deduction-checklist",
    category: "Investing & Tax Prep",
    title: "Freelancer / Solo Builder Tax Deduction Prep",
    free: false,
    summary: "Organize software, gear, home office, and contractor receipts before tax season.",
    prompt: "Create a structured tax-prep checklist for a solo online creator/freelancer in [COUNTRY]. Categorize common deductible expense buckets (software, hosting, APIs, equipment, education, payment fees), list exact receipt fields to store, and highlight questions to verify with a licensed local accountant."
  },
  {
    id: "pro-hysa-ladder",
    category: "Investing & Tax Prep",
    title: "Emergency Fund Tiering & Liquidity Plan",
    free: false,
    summary: "Balance instant access against idle checking inflation erosion.",
    prompt: "My monthly essential expenses are $[EXPENSES] and my total cash reserve is $[CASH]. Show how to structure a 3-tier liquidity setup (operating checking buffer, instant high-yield savings, optional low-risk short-term treasury/term bucket) with inflation erosion math vs 0.01% checking. Educational only."
  },
  {
    id: "pro-credit-utilization",
    category: "Investing & Tax Prep",
    title: "Credit Card Statement-Date Optimization Plan",
    free: false,
    summary: "Keep reported utilization under 10% without spending less.",
    prompt: "Explain my optimal credit card payment schedule based on these details: limit $[LIMIT], average monthly spend $[SPEND], statement closing date [DAY], due date [DAY]. Show the exact mid-cycle paydown amount and date to target 1-9% reported utilization while paying zero interest."
  },
  {
    id: "pro-sunday-money-reset",
    category: "Investing & Tax Prep",
    title: "5-Minute Sunday Money & Cashflow Reset",
    free: false,
    summary: "A repeatable weekly scorecard keeping net worth and income growing steadily.",
    prompt: "Generate a crisp 5-minute Sunday Money Reset checklist tailored to my goals: [LIST 2-3 GOALS]. Include: cashflow variance check, automated transfer verification, 1 recurring bill to audit, 1 income-building action for the week, and a simple monthly tracking table template."
  }
];

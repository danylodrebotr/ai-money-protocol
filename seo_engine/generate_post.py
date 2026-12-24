"""Automated daily SEO article generator & index/sitemap/RSS builder for AI Money Protocol."""

from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import logging
import os
import re
import sys
from pathlib import Path
from typing import Any
from xml.sax.saxutils import escape as xml_escape

from pydantic import BaseModel, Field

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
    stream=sys.stdout,
)
logger = logging.getLogger("seo_engine")

ROOT = Path(__file__).resolve().parent.parent
BLOG_DIR = ROOT / "blog"
DATA_DIR = ROOT / "data"
KEYWORDS_PATH = DATA_DIR / "seo_keywords.json"
HISTORY_PATH = DATA_DIR / "seo_history.json"
SITEMAP_PATH = ROOT / "sitemap.xml"
RSS_PATH = ROOT / "rss.xml"
SITE_URL = os.getenv("SITE_URL", "https://danylodrebotr.github.io/ai-money-protocol").rstrip("/")
BRAND_NAME = "AI Money Protocol"

FALLBACK_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-helium",
    "gemini-4-neon",
]

SYSTEM_INSTRUCTION = (
    "You are a senior personal-finance automation writer and technical SEO editor "
    "writing for Tier-1 English audiences (US, UK, Canada, Australia). "
    "Write clear, honest, practical, concrete, data-backed guides with zero fluff, "
    "zero fake income guarantees, and zero licensed financial-advice claims. "
    "Never use markdown syntax inside JSON paragraph strings (no **bold**, no ## headings)."
)


class ArticleSection(BaseModel):
    heading: str
    paragraphs: list[str]
    bullet_points: list[str] = Field(default_factory=list)


class FaqItem(BaseModel):
    question: str
    answer: str


class SeoArticle(BaseModel):
    title: str
    meta_description: str
    intro: str
    sections: list[ArticleSection]
    faqs: list[FaqItem]
    key_takeaways: list[str]


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return re.sub(r"-{2,}", "-", slug)[:72] or f"money-guide-{dt.date.today().isoformat()}"


def load_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def call_gemini_article(api_key: str, keyword: str, title_hint: str, category: str, cta_tool: str) -> SeoArticle:
    from google import genai
    from google.genai import types

    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(
            timeout=45_000,
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    )
    prompt = (
        f"Target SEO keyword: {keyword}\n"
        f"Suggested H1 title: {title_hint}\n"
        f"Category: {category}\n"
        f"Related free interactive tool on {BRAND_NAME}: {cta_tool}\n\n"
        "Requirements:\n"
        "1. Write an authoritative, scannable, practical 1,000 to 1,300 word article.\n"
        "2. title: compelling SEO headline under 72 characters containing the core intent.\n"
        "3. meta_description: crisp 140 to 158 character summary enticing clicks.\n"
        "4. intro: 2 short direct-answer sentences summarizing the practical payoff.\n"
        "5. sections: strictly 5 to 6 H2 sections. Each section has 2 to 3 crisp paragraphs "
        "(concrete steps, realistic dollar math, scripts, or common mistakes to avoid) plus "
        "3 to 5 actionable bullet_points.\n"
        "6. key_takeaways: strictly 3 concise bullet takeaways.\n"
        "7. faqs: strictly 4 real search-intent FAQ pairs with clear 2-sentence answers.\n"
        "8. Include a brief natural mention of the free private browser-based tool "
        f"'{cta_tool}' on {BRAND_NAME} where relevant, and include zero financial-advice guarantees.\n"
        "9. Output plain English only—no markdown asterisks, no hashtags, no emojis."
    )

    schema = SeoArticle.model_json_schema()
    last_err: Exception | None = None
    for model_name in FALLBACK_MODELS:
        try:
            logger.info("Generating SEO article with model: %s", model_name)
            interaction = client.interactions.create(
                model=model_name,
                system_instruction=SYSTEM_INSTRUCTION,
                input=prompt,
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": schema,
                },
            )
            if interaction.output_text:
                return SeoArticle.model_validate_json(interaction.output_text)
        except Exception as exc:
            last_err = exc
            logger.warning("Model %s failed (%s); trying next fallback.", model_name, exc)

    if last_err is not None:
        raise last_err
    raise RuntimeError("All Gemini models returned empty output.")


def clean_plain(text: str) -> str:
    return re.sub(r"\s+", " ", text.replace("**", "").replace("##", "").strip())


def estimate_read_time(article: SeoArticle) -> str:
    words = len(article.intro.split())
    for sec in article.sections:
        words += sum(len(p.split()) for p in sec.paragraphs)
        words += sum(len(b.split()) for b in sec.bullet_points)
    for faq in article.faqs:
        words += len(faq.question.split()) + len(faq.answer.split())
    mins = max(4, round(words / 210))
    return f"{mins} min read"


def build_article_html(article: SeoArticle, slug: str, category: str, published_at: str, read_time: str, cta_tool: str) -> str:
    canonical = f"{SITE_URL}/blog/{slug}.html"
    esc_title = html.escape(clean_plain(article.title))
    esc_desc = html.escape(clean_plain(article.meta_description)[:160])
    esc_cat = html.escape(category)
    esc_intro = html.escape(clean_plain(article.intro))
    esc_cta = html.escape(cta_tool)

    takeaways_html = "\n".join(
        f"          <li>{html.escape(clean_plain(t))}</li>" for t in article.key_takeaways[:5]
    )

    sections_blocks: list[str] = []
    for idx, sec in enumerate(article.sections):
        paras = "\n".join(f"      <p>{html.escape(clean_plain(p))}</p>" for p in sec.paragraphs if p.strip())
        bullets = ""
        if sec.bullet_points:
            li = "\n".join(f"        <li>{html.escape(clean_plain(b))}</li>" for b in sec.bullet_points if b.strip())
            bullets = f"\n      <ul>\n{li}\n      </ul>"
        sections_blocks.append(f"      <h2>{html.escape(clean_plain(sec.heading))}</h2>\n{paras}{bullets}")

        if idx == 1:
            sections_blocks.append(
                f"""      <div class="callout-cta">
        <span class="tag tag-ok">Free Browser Tool</span>
        <h3>Run This Calculation Privately in Seconds</h3>
        <p>Use our 100% client-side <strong>{esc_cta}</strong>—zero bank logins, zero data uploaded to any server.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <a href="../index.html#tools" class="btn btn-primary btn-sm">Launch {esc_cta} →</a>
          <a href="../store.html" class="btn btn-outline btn-sm">See Automation Playbooks</a>
        </div>
      </div>"""
            )

    sections_html = "\n\n".join(sections_blocks)

    faq_blocks: list[str] = []
    faq_ld_entities: list[dict[str, Any]] = []
    for item in article.faqs:
        q = clean_plain(item.question)
        a = clean_plain(item.answer)
        faq_blocks.append(
            f"""      <details class="faq-item">
        <summary>{html.escape(q)}</summary>
        <p>{html.escape(a)}</p>
      </details>"""
        )
        faq_ld_entities.append(
            {
                "@type": "Question",
                "name": q,
                "acceptedAnswer": {"@type": "Answer", "text": a},
            }
        )
    faqs_html = "\n".join(faq_blocks)

    aff_label = os.getenv("AFFILIATE_PRIMARY_LABEL", "").strip()
    aff_url = os.getenv("AFFILIATE_PRIMARY_URL", "").strip()
    aff_html = ""
    if aff_label and aff_url.startswith(("http://", "https://")):
        aff_html = (
            f'\n        <p style="font-size:0.84rem;color:var(--muted);margin-top:12px;">'
            f'Recommended resource: <a href="{html.escape(aff_url)}" target="_blank" rel="nofollow sponsored noopener">'
            f'{html.escape(aff_label)}</a> (partner link).</p>'
        )

    article_ld = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": clean_plain(article.title),
        "description": clean_plain(article.meta_description)[:160],
        "datePublished": published_at,
        "dateModified": published_at,
        "author": {"@type": "Organization", "name": BRAND_NAME},
        "publisher": {"@type": "Organization", "name": BRAND_NAME},
        "mainEntityOfPage": {"@type": "WebPage", "@id": canonical},
    }
    faq_ld = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faq_ld_entities,
    }

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{esc_title} — {BRAND_NAME}</title>
  <meta name="description" content="{esc_desc}">
  <link rel="canonical" href="{canonical}">
  <link rel="alternate" type="application/rss+xml" title="{BRAND_NAME} Blog RSS" href="../rss.xml">
  <meta property="og:type" content="article">
  <meta property="og:title" content="{esc_title}">
  <meta property="og:description" content="{esc_desc}">
  <meta property="og:url" content="{canonical}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="../assets/styles.css">
  <style>
    .article-wrap {{ max-width: 820px; margin: 38px auto 68px; background: var(--card); border: 1px solid var(--border); border-radius: 22px; padding: 36px; box-shadow: var(--shadow); }}
    .article-meta {{ display: flex; flex-wrap: wrap; gap: 12px; align-items: center; color: var(--muted); font-size: 0.85rem; margin-bottom: 16px; }}
    .article-wrap h1 {{ margin: 0 0 14px; font-size: clamp(1.8rem, 3.6vw, 2.5rem); line-height: 1.15; letter-spacing: -0.025em; }}
    .article-intro {{ font-size: 1.06rem; color: #e2e8f0; border-left: 3px solid var(--emerald); padding-left: 16px; margin: 0 0 24px; }}
    .takeaways {{ background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.35); border-radius: 14px; padding: 18px 20px; margin-bottom: 28px; }}
    .takeaways h2 {{ margin: 0 0 10px; font-size: 1rem; color: #6ee7b7; }}
    .takeaways ul {{ margin: 0; padding-left: 20px; }}
    .article-wrap h2 {{ margin: 30px 0 10px; font-size: 1.38rem; color: var(--text); letter-spacing: -0.015em; }}
    .article-wrap p, .article-wrap li {{ color: #cbd5e1; font-size: 0.98rem; line-height: 1.68; }}
    .callout-cta {{ margin: 28px 0; background: #080d18; border: 1px solid rgba(16, 185, 129, 0.45); border-radius: 16px; padding: 22px; }}
    .callout-cta h3 {{ margin: 10px 0 6px; font-size: 1.18rem; }}
    .callout-cta p {{ margin: 0 0 14px; font-size: 0.92rem; color: var(--muted); }}
    .article-bottom-cta {{ margin-top: 34px; padding: 24px; border-radius: 16px; background: linear-gradient(135deg, rgba(245, 197, 66, 0.12), rgba(16, 185, 129, 0.08)); border: 1px solid rgba(245, 197, 66, 0.45); }}
    @media (max-width: 700px) {{ .article-wrap {{ padding: 22px; margin: 22px auto 48px; }} }}
  </style>
  <script type="application/ld+json">{json.dumps(article_ld, ensure_ascii=False)}</script>
  <script type="application/ld+json">{json.dumps(faq_ld, ensure_ascii=False)}</script>
</head>
<body>
  <header class="navbar">
    <div class="container nav-inner">
      <a href="../index.html" class="brand">
        <span class="brand-mark">AM</span>
        <span>{BRAND_NAME}</span>
      </a>
      <nav class="nav-links">
        <a href="../index.html#tools">Tools</a>
        <a href="index.html" style="color:var(--text);">Blog</a>
        <a href="../store.html">Store</a>
        <a href="../index.html#pricing">Pricing</a>
        <a href="../privacy.html">Privacy</a>
      </nav>
      <div class="nav-actions">
        <a href="../index.html#tools" class="btn btn-primary btn-sm">Free Toolkit</a>
      </div>
    </div>
  </header>

  <main class="container">
    <article class="article-wrap">
      <div class="article-meta">
        <span class="tag tag-gold">{esc_cat}</span>
        <span>Published {published_at}</span>
        <span>· {read_time}</span>
        <span>· Educational guide</span>
      </div>
      <h1>{esc_title}</h1>
      <p class="article-intro">{esc_intro}</p>

      <div class="takeaways">
        <h2>Key Takeaways</h2>
        <ul>
{takeaways_html}
        </ul>
      </div>

{sections_html}

      <h2>Frequently Asked Questions</h2>
      <div class="faq-list" style="max-width:100%;">
{faqs_html}
      </div>

      <div class="article-bottom-cta">
        <span class="tag tag-gold">Ready to Automate?</span>
        <h3 style="margin:10px 0 6px;">Turn This Guide Into a 15-Minute System</h3>
        <p style="margin:0 0 14px;color:#e2e8f0;">
          Launch our free browser calculators or grab the Complete All-Access Bundle (Playbook + 50 AI Prompts + Budget Tracker CSV) for $29 one-time.
        </p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <a href="../index.html#tools" class="btn btn-primary btn-sm">Try Free Toolkit</a>
          <a href="../store.html" class="btn btn-gold btn-sm">Get Complete Bundle — $29</a>
        </div>{aff_html}
      </div>

      <p style="font-size:0.82rem;color:var(--muted);margin-top:24px;">
        <em>Disclaimer: Educational content only—not licensed financial, tax, or legal advice. Always verify numbers against your official statements.</em>
      </p>
    </article>
  </main>

  <footer class="footer">
    <div class="container footer-inner">
      <div>© 2026 {BRAND_NAME}</div>
      <div class="footer-links">
        <a href="../index.html">Home</a>
        <a href="index.html">Blog</a>
        <a href="../store.html">Store</a>
        <a href="../privacy.html">Privacy Policy</a>
        <a href="../terms.html">Terms of Service</a>
      </div>
    </div>
  </footer>
</body>
</html>
"""


def rebuild_blog_index(history: dict[str, Any]) -> None:
    articles = list(reversed(history.get("articles", [])))
    cards: list[str] = []
    for art in articles:
        slug = art["slug"]
        title = html.escape(art["title"])
        desc = html.escape(art["description"])
        cat = html.escape(art.get("category", "Guides"))
        pub = html.escape(art.get("published_at", dt.date.today().isoformat()))
        rt = html.escape(art.get("read_time", "6 min read"))
        cards.append(
            f"""      <article class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <span class="tag tag-gold">{cat}</span>
            <span style="font-size:0.78rem;color:var(--muted);">{pub} · {rt}</span>
          </div>
          <h2 style="margin:6px 0 8px;font-size:1.18rem;line-height:1.3;">
            <a href="{slug}.html" style="color:var(--text);">{title}</a>
          </h2>
          <p style="margin:0;color:var(--muted);font-size:0.9rem;">{desc}</p>
        </div>
        <div>
          <a href="{slug}.html" class="btn btn-outline btn-sm">Read Full Guide →</a>
        </div>
      </article>"""
        )

    cards_html = "\n".join(cards)
    page = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI Money Guides &amp; Automation Blog — {BRAND_NAME}</title>
  <meta name="description" content="Practical, data-backed guides on stopping hidden subscription leaks, automating 50/30/20 payday routing, cutting investment fees, and using AI money prompts.">
  <link rel="canonical" href="{SITE_URL}/blog/index.html">
  <link rel="alternate" type="application/rss+xml" title="{BRAND_NAME} Blog RSS" href="../rss.xml">
  <link rel="stylesheet" href="../assets/styles.css">
</head>
<body>
  <header class="navbar">
    <div class="container nav-inner">
      <a href="../index.html" class="brand">
        <span class="brand-mark">AM</span>
        <span>{BRAND_NAME}</span>
      </a>
      <nav class="nav-links">
        <a href="../index.html#tools">Tools</a>
        <a href="index.html" style="color:var(--text);">Blog</a>
        <a href="../store.html">Store</a>
        <a href="../index.html#pricing">Pricing</a>
        <a href="../privacy.html">Privacy</a>
      </nav>
      <div class="nav-actions">
        <a href="../index.html#tools" class="btn btn-primary btn-sm">Free Toolkit</a>
      </div>
    </div>
  </header>

  <main class="container">
    <section class="hero" style="padding:52px 0 28px;">
      <div class="pill">● Updated Daily · Actionable Money Automation</div>
      <h1>Free Playbooks &amp;<br><span class="gradient-text">Cash Flow Automation Guides.</span></h1>
      <p>
        Honest math, step-by-step systems, and copy-paste scripts to eliminate silent spending leaks and automate long-term compounding.
      </p>
    </section>

    <section class="grid-2" style="margin-bottom:46px;">
{cards_html}
    </section>

    <section class="card" style="text-align:center;padding:30px 22px;margin-bottom:54px;">
      <span class="tag tag-ok">Skip the Spreadsheet</span>
      <h2 style="margin:10px 0 8px;">Run Your Numbers Privately Right Now</h2>
      <p style="color:var(--muted);max-width:580px;margin:0 auto 18px;">
        Scan bank CSVs locally in your browser, simulate 50/30/20 compounding, or grab our ready-made digital products bundle.
      </p>
      <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
        <a href="../index.html#tools" class="btn btn-primary">Launch Free Toolkit</a>
        <a href="../store.html" class="btn btn-gold">Browse Digital Store</a>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="container footer-inner">
      <div>© 2026 {BRAND_NAME} · Educational guides only, not financial advice.</div>
      <div class="footer-links">
        <a href="../index.html">Home</a>
        <a href="../store.html">Store</a>
        <a href="../rss.xml">RSS Feed</a>
        <a href="../sitemap.xml">Sitemap</a>
        <a href="../privacy.html">Privacy Policy</a>
        <a href="../terms.html">Terms of Service</a>
      </div>
    </div>
  </footer>
</body>
</html>
"""
    BLOG_DIR.mkdir(parents=True, exist_ok=True)
    (BLOG_DIR / "index.html").write_text(page, encoding="utf-8")


def rebuild_sitemap(history: dict[str, Any]) -> None:
    today = dt.date.today().isoformat()
    urls: list[tuple[str, str, str]] = [
        (f"{SITE_URL}/", today, "1.0"),
        (f"{SITE_URL}/store.html", today, "0.9"),
        (f"{SITE_URL}/blog/index.html", today, "0.9"),
        (f"{SITE_URL}/privacy.html", today, "0.3"),
        (f"{SITE_URL}/terms.html", today, "0.3"),
    ]
    for art in history.get("articles", []):
        pub = art.get("published_at", today)
        urls.append((f"{SITE_URL}/blog/{art['slug']}.html", pub, "0.8"))

    body = "\n".join(
        f"""  <url>
    <loc>{xml_escape(loc)}</loc>
    <lastmod>{lastmod}</lastmod>
    <priority>{prio}</priority>
  </url>"""
        for loc, lastmod, prio in urls
    )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{body}\n"
        "</urlset>\n"
    )
    SITEMAP_PATH.write_text(xml, encoding="utf-8")


def rebuild_rss(history: dict[str, Any]) -> None:
    articles = list(reversed(history.get("articles", [])))[:25]
    items: list[str] = []
    for art in articles:
        link = f"{SITE_URL}/blog/{art['slug']}.html"
        pub_raw = art.get("published_at", dt.date.today().isoformat())
        try:
            pub_dt = dt.datetime.strptime(pub_raw, "%Y-%m-%d").replace(tzinfo=dt.timezone.utc)
        except ValueError:
            pub_dt = dt.datetime.now(dt.timezone.utc)
        rfc = pub_dt.strftime("%a, %d %b %Y 11:00:00 +0000")
        items.append(
            f"""    <item>
      <title>{xml_escape(art['title'])}</title>
      <link>{xml_escape(link)}</link>
      <guid>{xml_escape(link)}</guid>
      <pubDate>{rfc}</pubDate>
      <description>{xml_escape(art['description'])}</description>
    </item>"""
        )

    now_rfc = dt.datetime.now(dt.timezone.utc).strftime("%a, %d %b %Y %H:%M:%S +0000")
    rss = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0">\n'
        "  <channel>\n"
        f"    <title>{xml_escape(BRAND_NAME)} — Cash Flow Automation Guides</title>\n"
        f"    <link>{xml_escape(SITE_URL)}/blog/index.html</link>\n"
        "    <description>Daily practical guides on stopping subscription leaks, automating budgets, and cutting investment fees.</description>\n"
        "    <language>en-us</language>\n"
        f"    <lastBuildDate>{now_rfc}</lastBuildDate>\n"
        + "\n".join(items)
        + "\n  </channel>\n</rss>\n"
    )
    RSS_PATH.write_text(rss, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate daily SEO blog article for AI Money Protocol.")
    parser.add_argument("--rebuild-only", action="store_true", help="Only rebuild blog index, sitemap.xml, and rss.xml.")
    parser.add_argument("--keyword", type=str, default="", help="Optional custom SEO keyword override.")
    args = parser.parse_args()

    history = load_json(HISTORY_PATH, {"site_url": SITE_URL, "articles": []})
    if args.rebuild_only:
        rebuild_blog_index(history)
        rebuild_sitemap(history)
        rebuild_rss(history)
        logger.info("Rebuilt blog/index.html, sitemap.xml, and rss.xml (%d articles).", len(history.get("articles", [])))
        return 0

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        logger.error("GEMINI_API_KEY is missing. Set it as a GitHub Actions secret or environment variable.")
        return 1

    keywords = load_json(KEYWORDS_PATH, [])
    used_slugs = {a["slug"] for a in history.get("articles", [])}

    custom_kw = args.keyword.strip()
    if custom_kw:
        slug = slugify(custom_kw)
        if slug in used_slugs:
            slug = f"{slug}-{dt.date.today().strftime('%Y%m%d')}"
        target = {
            "id": len(history.get("articles", [])) + 1,
            "slug": slug,
            "keyword": custom_kw,
            "title_hint": custom_kw.title(),
            "category": "AI Finance Workflows",
            "cta_tool": "Subscription Leak Scanner",
        }
    else:
        target = next((k for k in keywords if k.get("slug") not in used_slugs), None)
        if not target:
            logger.info("All %d seeded keywords have been published! Nothing new to generate.", len(keywords))
            rebuild_blog_index(history)
            rebuild_sitemap(history)
            rebuild_rss(history)
            return 0

    article = call_gemini_article(
        api_key=api_key,
        keyword=target["keyword"],
        title_hint=target.get("title_hint", target["keyword"]),
        category=target.get("category", "Cash Flow Automation"),
        cta_tool=target.get("cta_tool", "50/30/20 Payday Automator"),
    )

    published_at = dt.date.today().isoformat()
    read_time = estimate_read_time(article)
    slug = target["slug"]

    page_html = build_article_html(
        article=article,
        slug=slug,
        category=target.get("category", "Cash Flow Automation"),
        published_at=published_at,
        read_time=read_time,
        cta_tool=target.get("cta_tool", "50/30/20 Payday Automator"),
    )

    BLOG_DIR.mkdir(parents=True, exist_ok=True)
    out_file = BLOG_DIR / f"{slug}.html"
    out_file.write_text(page_html, encoding="utf-8")
    logger.info("Wrote article: %s", out_file.relative_to(ROOT))

    history.setdefault("articles", []).append(
        {
            "id": target.get("id", len(history.get("articles", [])) + 1),
            "slug": slug,
            "title": clean_plain(article.title),
            "description": clean_plain(article.meta_description)[:160],
            "category": target.get("category", "Cash Flow Automation"),
            "keyword": target["keyword"],
            "published_at": published_at,
            "read_time": read_time,
            "cta_tool": target.get("cta_tool", "50/30/20 Payday Automator"),
        }
    )
    save_json(HISTORY_PATH, history)

    rebuild_blog_index(history)
    rebuild_sitemap(history)
    rebuild_rss(history)
    logger.info("Updated blog/index.html, sitemap.xml, rss.xml, and data/seo_history.json.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

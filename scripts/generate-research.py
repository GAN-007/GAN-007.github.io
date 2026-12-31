#!/usr/bin/env python3
"""Rebuild scholarly HTML from the versioned public Markdown sources.
Requires Pandoc 2+ and Python 3; no network access or third-party Python packages.
"""
from pathlib import Path
import html
import json
import re
import subprocess
from urllib.parse import quote
ROOT = Path(__file__).resolve().parent.parent
BASE = "https://gan-007.github.io"
AUTHOR = "George Alfred Nyamema"
DATE = "2026-12-31"
REPORTS = [
    ("ai-2026", "AI 2026", "AI economics · Finance · Commerce · Infrastructure"),
    ("evidence-gated-autonomy", "Evidence-Gated Autonomy", "LLM agent governance · Synthetic policy conformance"),
    ("beyond-green-builds", "Beyond Green Builds", "Software assurance · Synthetic mutation testing"),
    ("web-navigation", "From URL to User Experience", "Networking · Web architecture"),
    ("trustworthy-business-intelligence", "Trustworthy Business Intelligence", "Business intelligence · Evidence-grounded AI"),
    ("computing-history", "From the Analytical Engine to ChatGPT", "History of computing · Programmable intelligence"),
    ("defensive-ai-cybersecurity", "Artificial Intelligence in Malware Defense", "Defensive cybersecurity · Accountable AI response"),
    ("ai-financial-market-analysis", "Evaluating AI for Financial Market Analysis", "Financial analysis · Temporal validation"),
    ("inventory-finance", "Beyond Access to Credit", "Financial inclusion · Responsible inventory finance"),
]
# LinkedIn publication dates are separate from the publication date of this expanded edition.
ORIGINALS = {
    "web-navigation": ("2023-01-23", "23 January 2023", "https://www.linkedin.com/pulse/when-you-type-httpswwwgooglecom-your-browser-press-enter-nyamema", "1.0"),
    "trustworthy-business-intelligence": ("2023-02-15", "15 February 2023", "https://www.linkedin.com/pulse/what-do-you-think-role-chatgpt-business-analysis-growing-nyamema", "1.0"),
    "computing-history": ("2023-02-22", "22 February 2023", "https://www.linkedin.com/pulse/how-did-charles-babbage-ada-lovelace-allan-turing-lead-george-nyamema", "2.0"),
    "defensive-ai-cybersecurity": ("2023-04-28", "28 April 2023", "https://www.linkedin.com/pulse/what-ai-do-computer-viruses-worms-spyware-george-nyamema", "2.0"),
    "ai-financial-market-analysis": ("2023-04-29", "29 April 2023", "https://www.linkedin.com/pulse/ai-technical-analysis-markets-george-nyamema/", "2.0"),
    "inventory-finance": ("2026-11-24", "24 November 2026", "https://www.linkedin.com/feed/update/urn:li:activity:7530989084710694912/", "1.0"),
}
# Exact record-level archive identifiers. Each was resolved to the matching public
# report and the Zenodo file MD5 verified against the portfolio PDF on 2026-12-31.
# AI 2026 is published here but is not part of this archival release.
ZENODO_DOIS = {
    "evidence-gated-autonomy": "10.5281/zenodo.25836972",
    "beyond-green-builds": "10.5281/zenodo.25837005",
    "web-navigation": "10.5281/zenodo.25837041",
    "trustworthy-business-intelligence": "10.5281/zenodo.25837057",
    "computing-history": "10.5281/zenodo.25837072",
    "defensive-ai-cybersecurity": "10.5281/zenodo.25837076",
    "ai-financial-market-analysis": "10.5281/zenodo.25837097",
    "inventory-finance": "10.5281/zenodo.25837105",
}
PHOTO = "/assets/images/george-nyamema-hero-640.webp"

def esc(val): return html.escape(val, quote=True)

def shell(title, desc, path, content, metadata="", structured=""):
    canonical=BASE+path
    og_image=BASE+(path+"cover.jpg" if path=="/research/ai-2026/" else PHOTO)
    og_extra='\n<meta property="og:image:alt" content="Two distinct AI 2026 benchmark and adoption indicators, with separate denominators.">\n<meta name="twitter:card" content="summary_large_image">\n<meta property="article:published_time" content="2026-12-31">' if path=="/research/ai-2026/" else ""
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#020a18">
<meta name="robots" content="index, follow">
<meta name="author" content="{AUTHOR}">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canonical}">
<link rel="icon" href="/main.png" type="image/png">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{og_image}">{og_extra}
<meta property="og:type" content="{'article' if metadata else 'website'}">
{metadata}
{structured}
<link rel="stylesheet" href="/research/research.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div class="shell nav">
<a href="/" class="brand">GN <span>George Nyamema</span></a>
<nav aria-label="Primary navigation"><a href="/">Portfolio</a><a href="/research/" {'aria-current="page"' if path=="/research/" else ''}>Research</a></nav>
</div></header>
{content}
<footer class="shell"><p>© 2026 George Alfred Nyamema · Independent technical research · <a href="/privacy.html">Privacy</a></p></footer>
</body>
</html>'''

cards = []
for slug, short, theme in REPORTS:
    directory=ROOT/"research"/slug
    manuscript=(directory/"manuscript.md").read_text()
    title=manuscript.splitlines()[0].removeprefix("# ")
    match=re.search(r"^#{2,3} Abstract\s*$",manuscript,re.M)
    if match is None:
        raise ValueError(f"Missing abstract: {slug}")
    body=manuscript[match.start():]
    if match.group(0).startswith("###"):
        body=re.sub(r"^###(#+)? ",lambda m:"##"+(m.group(1) or "")+" ",body,flags=re.M)
    abstract=body.split("## Abstract",1)[1].strip().split("\n\n",1)[0]
    # Retain provenance sections that originally precede the abstract, after readable abstract.
    provenance=re.search(r"^## Publication provenance and disclosure\s*$",manuscript[:match.start()],re.M)
    if provenance:
        section=manuscript[provenance.start():match.start()].strip()
        endabstract=body.index(abstract)+len(abstract)
        body=body[:endabstract]+"\n\n"+section+body[endabstract:]
    original=ORIGINALS.get(slug)
    version=original[3] if original else "1.0"
    original_info=(f'<p class="original-publication"><time datetime="{original[0]}">{original[1]}</time> · <a href="{esc(original[2])}">LinkedIn ↗</a></p><p class="collection-date">Prepared for this collection: <time datetime="{DATE}">31 December 2026</time> · Version {version}</p>' if original else f'<p><time datetime="{DATE}">31 December 2026</time> · Version {version}</p>')
    subtitle=re.search(r"^## (?!Publication provenance and disclosure)([^\n]+)$",manuscript[:match.start()],re.M)
    subtitle_html=f'\n<p class="lead">{esc(subtitle.group(1))}</p>' if subtitle else ""
    has_zip=(directory/"reproducibility.zip").is_file()
    zip_top='<a class="button secondary" href="reproducibility.zip" download>Reproducibility ZIP</a>' if has_zip else ""
    zip_bottom='<a class="button secondary" href="reproducibility.zip" download>Download reproducibility ZIP</a>' if has_zip else ""
    zip_card=f'<a href="/research/{slug}/reproducibility.zip" download>Reproducibility ZIP</a>' if has_zip else ""
    download_heading="Full report and reproducibility files" if has_zip else "Full report and manuscript"
    download_desc="These free files reproduce the synthetic experiment described above. The PDF contains searchable text." if has_zip else "The full report and its Markdown source are freely available. The PDF contains searchable text."
    card_date=(f'<time datetime="{original[0]}">{original[1]}</time> · LinkedIn' if original else f'<time datetime="{DATE}">31 December 2026</time> · v{version}')
    path=f"/research/{slug}/"
    pdf_url=BASE+path+"report.pdf"
    doi=ZENODO_DOIS.get(slug)
    doi_url=f"https://doi.org/{doi}" if doi else None
    doi_link=(f'<a class="button secondary archive-doi" href="{doi_url}" aria-label="Cite this report on Zenodo">Cite this report (DOI)</a>' if doi else "")
    metadata="\n".join(f'<meta name="{name}" content="{esc(value)}">' for name,value in [
        ("citation_title",title),("citation_author",AUTHOR),("citation_publication_date","2026/12/31"),
        ("citation_pdf_url",pdf_url),
        *([("citation_doi",doi)] if doi else []),
    ])
    jsonld=json.dumps({"@context":"https://schema.org","@type":"ScholarlyArticle","name":title,"headline":title,
        "author":{"@type":"Person","name":AUTHOR,"url":BASE+"/","image":BASE+PHOTO},
        "datePublished":DATE,"dateModified":DATE,"description":abstract,"url":BASE+path,
        "mainEntityOfPage":BASE+path,"encoding":{"@type":"MediaObject","contentUrl":pdf_url,"encodingFormat":"application/pdf"},
        "isAccessibleForFree":True,"image":BASE+(path+"cover.jpg" if slug=="ai-2026" else PHOTO),
        **({"identifier":{"@type":"PropertyValue","propertyID":"DOI","value":doi},"sameAs":doi_url} if doi else {})},ensure_ascii=False).replace("</","<\\/")
    share_link=(f'<a class="button secondary" href="https://www.linkedin.com/sharing/share-offsite/?url={quote(BASE+path, safe="")}">Share on LinkedIn</a>' if slug=="ai-2026" else "")
    fragment=subprocess.run(["pandoc","--from=markdown+autolink_bare_uris","--to=html5","--wrap=none"],input=body,text=True,check=True,capture_output=True).stdout
    fragment=re.sub(r"(<table(?:\s+[^>]*)?>)", r'<div class="table-scroll" role="region" aria-label="Research data table" tabindex="0">\1',fragment).replace("</table>","</table></div>")
    content=f'''<main id="main" class="shell article-shell"><article>
<p class="breadcrumb"><a href="/research/">Research</a> / Technical report</p>
<header class="article-header">
<p class="kicker">{esc(theme)}</p>
<h1>{esc(title)}</h1>{subtitle_html}
<div class="byline"><img src="{PHOTO}" width="80" height="80" alt="Portrait of George Alfred Nyamema"><div><strong>{AUTHOR}</strong>{original_info}<p>Independent technical report · Not peer-reviewed</p></div></div>
</header>
<div class="prose">
{fragment}
</div>
<section class="download-band" aria-labelledby="repro-title"><h2 id="repro-title">{download_heading}</h2>
<p>{download_desc}</p>
<div class="actions"><a class="button" href="report.pdf" type="application/pdf">Read or download PDF</a>{zip_bottom}<a href="manuscript.md">Markdown source</a></div></section>
<p><a href="/research/">← All research reports</a></p></article></main>'''
    # Place download links immediately after the author line for readers and crawlers while keeping abstract visible next.
    content=content.replace('</header>\n<div class="prose">',f'<div class="actions top-actions"><a class="button" href="report.pdf" type="application/pdf">PDF full text</a>{zip_top}{doi_link}{share_link}</div></header>\n<div class="prose">',1)
    (directory/"index.html").write_text(shell(title,abstract,path,content,metadata,f'<script type="application/ld+json">{jsonld}</script>'),encoding="utf-8")
    teaser=abstract.split(". ")[0]+"."
    cards.append(f'''<article class="report-card"><p class="kicker">{esc(theme)}</p><h2><a href="{path}">{esc(title)}</a></h2><p class="meta">{AUTHOR} · {card_date}</p><p>{esc(teaser)}</p><div class="actions"><a class="button" href="{path}">Read report <span aria-hidden="true">→</span></a><a class="button secondary" href="{path}report.pdf">PDF</a>{zip_card}{doi_link}</div></article>''')

description="Independent technical research by George Alfred Nyamema on reliable AI systems, software assurance, web architecture, computing history, business intelligence and responsible financial systems."
content=f'''<main id="main" class="shell"><header class="research-hero"><p class="kicker">ENGINEERING · AI · REPRODUCIBLE SYSTEMS</p><h1>Research &amp; technical reports</h1><p class="lead">{description}</p><div class="byline"><img src="{PHOTO}" width="80" height="80" alt="Portrait of George Alfred Nyamema"><div><strong>{AUTHOR}</strong><p>Independent researcher · Engineering, Data &amp; AI</p></div></div><p class="note">These are self-published independent technical reports, not peer-reviewed papers or institutional dissertations. Each article describes its evidence, methodology and limitations.</p></header><section aria-label="Published reports" class="report-grid">{''.join(cards)}</section></main>'''
(ROOT/"research"/"index.html").write_text(shell("Research & Technical Reports | "+AUTHOR,description,"/research/",content),encoding="utf-8")

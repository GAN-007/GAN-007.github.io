#!/usr/bin/env python3
"""Rebuild scholarly HTML from the versioned public Markdown sources.
Requires Pandoc 2+ and Python 3; no network access or third-party Python packages.
"""
from pathlib import Path
import html
import json
import re
import subprocess
ROOT = Path(__file__).resolve().parent.parent
BASE = "https://gan-007.github.io"
AUTHOR = "George Alfred Nyamema"
DATE = "2026-12-31"
REPORTS = [
    ("evidence-gated-autonomy", "Evidence-Gated Autonomy", "LLM agent governance · Synthetic policy conformance"),
    ("beyond-green-builds", "Beyond Green Builds", "Software assurance · Synthetic mutation testing"),
]
PHOTO = "/assets/images/george-nyamema-hero-640.webp"

def esc(val): return html.escape(val, quote=True)

def shell(title, desc, path, content, metadata="", structured=""):
    canonical=BASE+path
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
<meta property="og:image" content="{BASE+PHOTO}">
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
    body = manuscript[manuscript.index("## Abstract"):]
    abstract=body.split("## Abstract",1)[1].strip().split("\n\n",1)[0]
    path=f"/research/{slug}/"
    pdf_url=BASE+path+"report.pdf"
    metadata="\n".join(f'<meta name="{name}" content="{esc(value)}">' for name,value in [
        ("citation_title",title),("citation_author",AUTHOR),("citation_publication_date","2026/12/31"),
        ("citation_pdf_url",pdf_url),
    ])
    jsonld=json.dumps({"@context":"https://schema.org","@type":"ScholarlyArticle","name":title,"headline":title,
        "author":{"@type":"Person","name":AUTHOR,"url":BASE+"/","image":BASE+PHOTO},
        "datePublished":DATE,"dateModified":DATE,"description":abstract,"url":BASE+path,
        "mainEntityOfPage":BASE+path,"encoding":{"@type":"MediaObject","contentUrl":pdf_url,"encodingFormat":"application/pdf"},
        "isAccessibleForFree":True,"image":BASE+PHOTO},ensure_ascii=False).replace("</","<\\/")
    fragment=subprocess.run(["pandoc","--from=markdown+autolink_bare_uris","--to=html5","--wrap=none"],input=body,text=True,check=True,capture_output=True).stdout
    fragment=fragment.replace("<table>",'<div class="table-scroll" role="region" aria-label="Research data table" tabindex="0"><table>').replace("</table>","</table></div>")
    content=f'''<main id="main" class="shell article-shell"><article>
<p class="breadcrumb"><a href="/research/">Research</a> / Technical report</p>
<header class="article-header">
<p class="kicker">{esc(theme)}</p>
<h1>{esc(title)}</h1>
<div class="byline"><img src="{PHOTO}" width="80" height="80" alt="Portrait of George Alfred Nyamema"><div><strong>{AUTHOR}</strong><p><time datetime="{DATE}">31 December 2026</time> · Version 1.0</p><p>Independent technical report · Not peer-reviewed</p></div></div>
</header>
<div class="prose">
{fragment}
</div>
<section class="download-band" aria-labelledby="repro-title"><h2 id="repro-title">Full report and reproducibility files</h2>
<p>These free files reproduce the synthetic experiment described above. The PDF contains searchable text.</p>
<div class="actions"><a class="button" href="report.pdf" type="application/pdf">Read or download PDF</a><a class="button secondary" href="reproducibility.zip" download>Download reproducibility ZIP</a><a href="manuscript.md">Markdown source</a></div></section>
<p><a href="/research/">← All research reports</a></p></article></main>'''
    # Place download links immediately after the author line for readers and crawlers while keeping abstract visible next.
    content=content.replace('</header>\n<div class="prose">','<div class="actions top-actions"><a class="button" href="report.pdf" type="application/pdf">PDF full text</a><a class="button secondary" href="reproducibility.zip" download>Reproducibility ZIP</a></div></header>\n<div class="prose">',1)
    (directory/"index.html").write_text(shell(title,abstract,path,content,metadata,f'<script type="application/ld+json">{jsonld}</script>'),encoding="utf-8")
    teaser=abstract.split(". ")[0]+"."
    cards.append(f'''<article class="report-card"><p class="kicker">{esc(theme)}</p><h2><a href="{path}">{esc(title)}</a></h2><p class="meta">{AUTHOR} · <time datetime="{DATE}">31 December 2026</time> · v1.0</p><p>{esc(teaser)}</p><div class="actions"><a class="button" href="{path}">Read report <span aria-hidden="true">→</span></a><a class="button secondary" href="{path}report.pdf">PDF</a><a href="{path}reproducibility.zip" download>Reproducibility ZIP</a></div></article>''')

description="Independent technical research by George Alfred Nyamema on reliable AI systems, software assurance, and reproducible evaluation."
content=f'''<main id="main" class="shell"><header class="research-hero"><p class="kicker">ENGINEERING · AI · REPRODUCIBLE SYSTEMS</p><h1>Research &amp; technical reports</h1><p class="lead">{description}</p><div class="byline"><img src="{PHOTO}" width="80" height="80" alt="Portrait of George Alfred Nyamema"><div><strong>{AUTHOR}</strong><p>Independent researcher · Engineering, Data &amp; AI</p></div></div><p class="note">These are self-published, independent technical reports, not peer-reviewed papers or institutional theses. Each article describes its evidence, methodology, limitations and AI drafting assistance.</p></header><section aria-label="Published reports" class="report-grid">{''.join(cards)}</section></main>'''
(ROOT/"research"/"index.html").write_text(shell("Research & Technical Reports | "+AUTHOR,description,"/research/",content),encoding="utf-8")

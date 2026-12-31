#!/usr/bin/env python3
"""Regenerate the editorial research cover and searchable report PDF.
Requires Pillow and ReportLab; no API calls or customer data.
"""
from pathlib import Path
import re, html
from PIL import Image as PilImage, ImageDraw, ImageFont
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

P=Path(__file__).resolve().parent
F=Path('/usr/share/fonts/truetype/dejavu')
def font(size,bold=False): return ImageFont.truetype(str(F/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')),size)
w,h=1200,627
bg='#0c1826'; ink='#f4f6f5'; soft='#9bb1c4'; teal='#50c1c0'; orange='#f3bd6d'; line='#30485b'
im=PilImage.new('RGB',(w,h),bg); d=ImageDraw.Draw(im)
d.rectangle((0,0,1200,10),fill=teal)
d.text((52,34),'YEAR-END TECHNICAL REVIEW    /    31 DECEMBER 2026',font=font(19,True),fill=soft)
d.text((52,78),'AI 2026',font=font(62,True),fill=ink)
d.text((56,159),'From intelligence to infrastructure',font=font(35,True),fill=ink)
d.line((55,218,1145,218),fill=line,width=2)

def panel(x,title,subtitle,labels,values,tone):
    d.rounded_rectangle((x,248,x+525,520),radius=14,fill='#17293a',outline=line,width=2)
    d.text((x+22,266),title,font=font(23,True),fill=ink)
    d.text((x+22,302),subtitle,font=font(15),fill=soft)
    for i,(lab,val) in enumerate(zip(labels,values)):
        yy=346+i*78
        d.text((x+22,yy),lab,font=font(16,True),fill=soft)
        d.text((x+490,yy-4),str(val)+ '%',font=font(22,True),fill=ink,anchor='ra')
        d.rounded_rectangle((x+22,yy+30,x+490,yy+46),radius=8,fill=line)
        d.rounded_rectangle((x+22,yy+30,x+22+468*val/100,yy+46),radius=8,fill=tone)
panel(54,'01  COMPUTER USE','OSWorld · 2025 results, reported in 2026',['Earlier (approx.)','2025 result'],[12,66.3],teal)
panel(621,'02  ENTERPRISE OUTPUT','Agentic output-token share · 6-month sample',['6 months earlier','End November 2026'],[38,76],orange)
d.text((54,546),'Different denominators and periods; no causal or aggregate inference.',font=font(17),fill=soft)
d.text((54,576),'Sources: Stanford HAI AI Index 2026 [1]; OpenAI enterprise study, 15 Dec 2026 [5].',font=font(15),fill=soft)
d.text((1146,603),'GEORGE ALFRED NYAMEMA',font=font(14,True),fill=teal,anchor='ra')
im.save(P/'cover.png',optimize=True)
im.save(P/'cover.jpg',quality=92,optimize=True)

for n,f in [('Serif','DejaVuSerif.ttf'),('SerifBold','DejaVuSerif-Bold.ttf'),('Sans','DejaVuSans.ttf'),('SansBold','DejaVuSans-Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(n,str(F/f)))
pdfmetrics.registerFontFamily('Serif',normal='Serif',bold='SerifBold',italic='Serif',boldItalic='SerifBold')
pdfmetrics.registerFontFamily('Sans',normal='Sans',bold='SansBold',italic='Sans',boldItalic='SansBold')
INK=colors.HexColor('#1c2732'); MUTED=colors.HexColor('#506276'); ACCENT=colors.HexColor('#18656b'); PALE=colors.HexColor('#eaf3f4')
S={
 'title':ParagraphStyle('Title',fontName='SansBold',fontSize=23,leading=28,textColor=INK,spaceAfter=9),
 'author':ParagraphStyle('Author',fontName='SansBold',fontSize=15,leading=20,textColor=ACCENT,spaceAfter=4),
 'sub':ParagraphStyle('Meta',fontName='Sans',fontSize=9.3,leading=13,textColor=MUTED,spaceAfter=5),
 'h1':ParagraphStyle('H1',fontName='SansBold',fontSize=14,leading=18,textColor=ACCENT,spaceBefore=14,spaceAfter=7,keepWithNext=True),
 'body':ParagraphStyle('Body',fontName='Serif',fontSize=10.0,leading=14.2,textColor=INK,spaceAfter=7,allowWidows=0,allowOrphans=0),
 'small':ParagraphStyle('Small',fontName='Sans',fontSize=8.4,leading=11,textColor=MUTED,spaceAfter=6,splitLongWords=1),
 'th':ParagraphStyle('TH',fontName='SansBold',fontSize=8.4,leading=11,textColor=colors.white),
 'td':ParagraphStyle('TD',fontName='Sans',fontSize=8.7,leading=12,textColor=INK),
 'bullet':ParagraphStyle('Bullet',fontName='Serif',fontSize=10.0,leading=14.2,textColor=INK,leftIndent=12,firstLineIndent=-10,spaceAfter=7),
}
def fmt(val):
    val=html.escape(val)
    # Replace markdown links first to prevent doubled url wrapping.
    chunks=re.split(r'(\[[^\]\n]+\]\(https?://[^ )]+\))',val)
    for i,x in enumerate(chunks):
        m=re.fullmatch(r'\[([^\]]+)\]\((https?://[^ )]+)\)',x)
        if m:
            chunks[i]=f'<link href="{m.group(2)}" color="#18656b">{m.group(1)}</link>'
        else:
            x=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',x)
            x=re.sub(r'https://[^\s<;]+',lambda a:f'<link href="{a.group()}" color="#18656b">{a.group()}</link>',x)
            chunks[i]=x
    return ''.join(chunks)
def para(t,k='body'): return Paragraph(fmt(t),S[k])
def table(rows):
    matrix=[[x.strip() for x in r.strip('|').split('|')] for r in rows if not re.fullmatch(r'[|:\- ]+',r)]
    elements=Table([[para(c,'th' if i==0 else 'td') for c in row] for i,row in enumerate(matrix)],colWidths=[90,150,255],repeatRows=1,hAlign='LEFT')
    elements.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),ACCENT),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,PALE]),('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7),('LEFTPADDING',(0,0),(-1,-1),5),('RIGHTPADDING',(0,0),(-1,-1),5),('LINEBELOW',(0,-1),(-1,-1),0.4,MUTED)]))
    return elements
lines=(P/'manuscript.md').read_text().splitlines()
title,author,sub=lines[0][2:],lines[1],lines[2]; subtitle=lines[4][3:]
portrait=PilImage.open(P.parents[1]/'assets/images/george-nyamema-hero-640.webp').convert('RGB')
from io import BytesIO
b=BytesIO(); portrait.save(b,format='JPEG',quality=90);b.seek(0)
story=[para(title,'title'),para(subtitle,'sub'),para(author,'author')]
meta=Table([[Image(b,width=57,height=57),para(sub+' | Independent research','sub')]],colWidths=[67,428],hAlign='LEFT')
meta.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'MIDDLE'),('LEFTPADDING',(0,0),(-1,-1),0),('BOTTOMPADDING',(0,0),(-1,-1),7)]))
story+=[meta,Spacer(1,5)]
i=5
while i<len(lines):
    s=lines[i].strip()
    if not s: i+=1; continue
    if s.startswith('|'):
        rows=[]
        while i<len(lines) and lines[i].strip().startswith('|'):
            rows.append(lines[i].strip()); i+=1
        story.extend([table(rows),Spacer(1,8)]);continue
    if s.startswith('!['):
        # Source graphic is identical to the web and LinkedIn graphic.
        caption=lines[i+2].strip() if i+2<len(lines) else ''
        story.append(KeepTogether([Image(str(P/'cover.png'),width=495,height=258.64),para(caption,'small')]))
        i+=3;continue
    if s.startswith('## '): story.append(para(s[3:],'h1'))
    elif s.startswith('- '): story.append(para('• '+s[2:],'bullet'))
    elif re.match(r'^\[\d+\]',s): story.append(para(s,'small'))
    else: story.append(para(s))
    i+=1
def page(canvas,doc):
    W,H=A4;canvas.setStrokeColor(colors.HexColor('#b5c7cb'));canvas.line(50,39,W-50,39)
    canvas.setFont('Sans',8);canvas.setFillColor(MUTED);canvas.drawString(50,27,'INDEPENDENT TECHNICAL REPORT  |  31 DEC 2026  |  v1.0')
    canvas.drawRightString(W-50,27,str(doc.page))
doc=SimpleDocTemplate(str(P/'report.pdf'),pagesize=A4,leftMargin=50,rightMargin=50,topMargin=43,bottomMargin=50,title=title,author=author,subject='Independent narrative review of AI in 2026: finance, commerce, infrastructure and governance')
doc.build(story,onFirstPage=page,onLaterPages=page)

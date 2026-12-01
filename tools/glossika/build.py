# -*- coding: utf-8 -*-
"""Glossika ENARARE F1-F3 静态站点生成器。
每册 1000 句 = 20 单元（每单元 50 句），每句一种语言一行：中文 / 标准阿语 / 埃及阿语 逐行排列。
中文=edge-tts 云希男声；两种阿语=GMS-C 原书真人音。全部 data-audio 点击播放，不依赖浏览器发音。
"""
import json, os, html

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = 'D:/workbuddy工作区/2026-11-14-14-56-52/_work/glossika'
OUT = os.path.join(REPO, 'books')
ZHMAP = json.load(open(os.path.join(REPO, 'tools/glossika/zh_audio_map.json'), encoding='utf-8'))
ARMAP = json.load(open(os.path.join(REPO, 'tools/glossika/ar_audio_map.json'), encoding='utf-8'))

BOOKS = {
  1: {'id':'glossika-f1','title':'Glossika 阿语 · 一级','title_ar':'الْعَرَبِيَّةُ · الْمُسْتَوَى الْأَوَّل',
      'sub':'英语原句 → 中文 / 标准阿语 / 埃及阿语', 'n':1000},
  2: {'id':'glossika-f2','title':'Glossika 阿语 · 二级','title_ar':'الْعَرَبِيَّةُ · الْمُسْتَوَى الثَّانِي',
      'sub':'1000 句进阶句型 · 三语逐行对照', 'n':1000},
  3: {'id':'glossika-f3','title':'Glossika 阿语 · 三级','title_ar':'الْعَرَبِيَّةُ · الْمُسْتَوَى الثَّالِث',
      'sub':'1000 句高阶表达 · 三语逐行对照', 'n':1000},
}

def esc(s): return html.escape(str(s or ''), quote=True)

def aud(key, m):
    rel = m.get(key)
    if not rel: return ''
    return '../../audio/' + rel

def head(title, desc):
    return '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>''' + esc(title) + '''</title>
<meta name="description" content="''' + esc(desc) + '''">
<link rel="stylesheet" href="../../assets/style.css">
<link rel="stylesheet" href="../../assets/glossika.css">
<link rel="icon" type="image/svg+xml" href="../../assets/favicon.svg">
</head>'''

def header(book, unit=None):
    b = BOOKS[book]
    unit_attr = '' if unit is None else ' data-unit="%d"' % unit
    return '''<body class="g-book" data-book-id="''' + b['id'] + '''" data-unit-count="20"''' + unit_attr + '''>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="../../index.html"><span class="brand-mark">ع</span> 阿拉伯语口语学习站 <span class="brand-sub">《''' + esc(b['title']) + '''》</span></a>
    <span class="header-spacer"></span>
    <div class="header-tools">
      <a class="header-back" href="../../index.html"><span class="lbl-long">← 返回总导航</span><span class="lbl-short">← 总导航</span></a>
      <a class="btn btn-ghost btn-sm" href="index.html">教材首页</a>
      <button class="btn btn-sm btn-roman" data-roman-toggle onclick="toggleRoman()">原书罗马音</button>
    </div>
  </div>
  <div class="progressbar" id="scroll-progress"></div>
</header>'''

def crumbs(book, cur):
    b = BOOKS[book]
    if cur is None:
        return '''<nav class="crumb" aria-label="面包屑"><a href="../../index.html">总导航</a><span class="sep">›</span><span class="cur">《''' + esc(b['title']) + '''》</span></nav>
<div class="return-strip"><span class="rs-label">当前位置</span><a class="pill" href="../../index.html">① 总导航</a><span>›</span><span class="pill gold">② 教材首页</span>
<span style="margin-left:auto"><a href="../../index.html">← 返回总导航</a></span></div>'''
    return '''<nav class="crumb" aria-label="面包屑"><a href="../../index.html">总导航</a><span class="sep">›</span><a href="index.html">《''' + esc(b['title']) + '''》</a><span class="sep">›</span><span class="cur">第 ''' + str(cur) + ''' 单元</span></nav>
<div class="return-strip"><span class="rs-label">当前位置</span><a class="pill" href="../../index.html">① 总导航</a><span>›</span><a class="pill" href="index.html">② 教材首页</a><span>›</span><span class="pill gold">③ 第 ''' + str(cur) + ''' 单元</span>
<span style="margin-left:auto"><a href="index.html">↑ 返回教材首页</a>　·　<a href="../../index.html">← 返回总导航</a></span></div>'''

PLAYER_BAR = '''<div class="g-player" id="g-player" aria-label="全局播放条">
  <div class="gp-inner">
    <button class="gp-btn gp-main" id="gp-play" title="全局播放 / 暂停" aria-label="播放">
      <svg class="ic-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
      <svg class="ic-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/></svg>
    </button>
    <button class="gp-btn gp-ico" id="gp-prev" title="上一句" aria-label="上一句"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h2.5v12H6zM19 6v12l-9-6z"/></svg></button>
    <button class="gp-btn gp-ico" id="gp-next" title="下一句" aria-label="下一句"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 6H18v12h-2.5zM5 6l9 6-9 6z"/></svg></button>
    <button class="gp-btn gp-tog" id="gp-loop" title="循环播放本册">循环</button>
    <button class="gp-btn gp-tog" id="gp-shuffle" title="随机顺序播放">随机</button>
    <span class="gp-div"></span>
    <div class="gp-modes" id="gp-modes" role="group" aria-label="语言组合切换">
      <button type="button" class="gp-mode is-on" data-mode="zse" title="中文 + 标准阿语 + 埃及阿语">中标埃</button>
      <button type="button" class="gp-mode" data-mode="zs" title="中文 + 标准阿语">中标</button>
      <button type="button" class="gp-mode" data-mode="ze" title="中文 + 埃及阿语">中埃</button>
      <button type="button" class="gp-mode" data-mode="se" title="标准阿语 + 埃及阿语">标埃</button>
    </div>
    <span class="gp-div"></span>
    <button class="gp-btn gp-tog" id="gp-roman" data-roman-toggle onclick="toggleRoman()" title="显示 / 隐藏原书罗马音">罗马音</button>
    <span class="gp-info">
      <a class="gp-jump" id="gp-jump" href="#" hidden></a>
      <span class="gp-now" id="gp-now">点击 ▶ 开始全局播放</span>
      <span class="gp-count" id="gp-count">0 / 0</span>
    </span>
    <span class="gp-track" aria-hidden="true"><i id="gp-fill"></i></span>
  </div>
</div>'''

def footer():
    return '''<footer class="site-footer"><div class="wrap"><div class="foot-brand">ع　阿拉伯语口语学习站</div>
<div class="foot-links"><a href="../../index.html">总导航</a><a href="index.html">教材首页</a></div></div></footer>
''' + PLAYER_BAR + '''
<script src="playlist.js"></script>
<script src="../../assets/app.js"></script>
<script src="../../assets/glossika.js"></script>
</body></html>'''

def write_playlist(book, data):
    """生成整册播放清单：每句 [中文, zh音频hash, std音频hash, egy音频hash]
    路径由 hash 还原：audio/glossika/<h[0]>/<h>.mp3"""
    items = []
    for s in data:
        sid = s['id']
        hz = ZHMAP.get('g%d-%04d-zh' % (book, sid), '')
        hs = ARMAP.get('g%d-%04d-std' % (book, sid), '')
        he = ARMAP.get('g%d-%04d-egy' % (book, sid), '')
        # map 值形如 glossika/e/ea6497f...mp3 → 取 basename 去扩展名
        def h(v):
            if not v: return ''
            return os.path.splitext(os.path.basename(v))[0]
        items.append([s['zh'], h(hz), h(hs), h(he)])
    js = ('window.GLOSS_PLAYLIST=' + json.dumps(
        {'book': book, 'unitCount': 20, 'perUnit': 50, 'count': len(items), 'items': items},
        ensure_ascii=False, separators=(',', ':')) + ';\n')
    out = os.path.join(OUT, BOOKS[book]['id'], 'playlist.js')
    open(out, 'w', encoding='utf-8').write(js)
    print('F%d: playlist.js %.0f KB' % (book, len(js.encode('utf-8')) / 1024), flush=True)


def build_book(book):
    b = BOOKS[book]
    data = json.load(open(os.path.join(DATA, 'f%d_final.json' % book), encoding='utf-8'))
    outdir = os.path.join(OUT, b['id'])
    os.makedirs(outdir, exist_ok=True)
    write_playlist(book, data)

    cards = []
    for u in range(1, 21):
        lo = (u - 1) * 50 + 1; hi = u * 50
        cards.append('''<a class="g-unit" href="unit-%02d.html"><div class="gu-num">%02d</div>
<div class="gu-body"><div class="gu-title">第 %d 单元 · 句 %d–%d</div>
<div class="gu-sub">50 句 · 每句一行 · 中文 / 标准阿语 / 埃及阿语</div></div>
<div class="gu-go">开始 →</div></a>''' % (u, u, u, lo, hi))

    idx = (head(b['title'] + ' · 教材首页', 'Glossika ENARARE 三语对照句库，中文、标准阿语、埃及阿语，点击发音。')
        + header(book) + '<main class="wrap">\n' + crumbs(book, None)
        + '''<section class="hero g-hero"><h1>《''' + esc(b['title']) + '''》</h1>
<div class="hero-ar" dir="rtl" lang="ar">''' + b['title_ar'] + '''</div>
<div class="hero-meta"><span class="hero-chip">1000 句</span><span class="hero-chip">每句一行 · 中文 / 标准阿语 / 埃及阿语</span><span class="hero-chip">原书元音 + ROM 保留</span><span class="hero-chip">真人配音 + 中文男声</span></div>
</section>
<section class="section"><div class="section-head"><h2>本册说明</h2></div>
<div class="block"><p style="font-size:14.5px;line-height:1.95;color:var(--ink-2);margin:0">
《Glossika ENARARE》原书为英语例句配标准阿拉伯语与埃及阿拉伯语两种写法。本站将英文原句替换为<b>中文译文</b>，保留标准阿语与埃及阿语的原书元音标注及原书 ROM 转写。<b>每句按中文、标准阿语、埃及阿语各占一行排列</b>，逐行对照便于比对。每句配三段音频：中文为年轻男声合成，标准阿语与埃及阿语均为原书配套真人录音。<b>点击任意一行文字即可发音</b>；原书罗马音默认隐藏，可用顶栏「原书罗马音」开关显示。
</p></div></section>
<section class="section"><div class="section-head"><h2>单元目录</h2><span class="hint">每单元 50 句 · 共 1000 句</span></div>
<div class="g-unit-grid">''' + ''.join(cards) + '''</div></section>
</main>
''' + footer())
    open(os.path.join(outdir, 'index.html'), 'w', encoding='utf-8').write(idx)

    for u in range(1, 21):
        lo = (u - 1) * 50; hi = lo + 50
        blocks = []
        miss = {'zh': 0, 'std': 0, 'egy': 0}
        for s in data[lo:hi]:
            sid = s['id']
            zh_a = aud('g%d-%04d-zh' % (book, sid), ZHMAP)
            std_a = aud('g%d-%04d-std' % (book, sid), ARMAP)
            egy_a = aud('g%d-%04d-egy' % (book, sid), ARMAP)
            if not zh_a: miss['zh'] += 1
            if not std_a: miss['std'] += 1
            if not egy_a: miss['egy'] += 1

            def one_line(label, txt_cls, text, a, tip, roman='', lang='', line_cls=''):
                if a:
                    body = ('<span class="g-txt ' + txt_cls + ' playable" data-audio="' + a + '" title="' + tip + '"' + lang + '>'
                            + text + '</span>')
                else:
                    body = '<span class="g-txt ' + txt_cls + ' g-noaudio" title="暂无音频"' + lang + '>' + text + '</span>'
                if roman:
                    body += '<span class="g-roman">' + roman + '</span>'
                return ('<div class="g-line ' + line_cls + '"><span class="g-tag">' + label + '</span>'
                        '<div class="g-line-body">' + body + '</div></div>')

            zh_line = one_line('中文', 'g-zh', esc(s['zh']), zh_a, '点击听中文', '', '', 'g-lang-zh')
            std_line = one_line('标准阿语', 'g-ar', esc(s['ar']), std_a, '点击听标准阿语',
                                'ROM · ' + esc(s['ar_rom']), ' lang="ar"', 'g-lang-std')
            egy_line = one_line('埃及阿语', 'g-ar', esc(s['are']), egy_a, '点击听埃及阿语',
                                'ROM · ' + esc(s['are_rom']), ' lang="ar"', 'g-lang-egy')
            blocks.append('''<div class="g-sent" id="sent-%d">
<div class="g-sent-no">%d</div>
<div class="g-sent-body">%s%s%s</div>
</div>''' % (sid, sid, zh_line, std_line, egy_line))
        prev_html = '<a class="btn btn-sm" href="unit-%02d.html">← 上一单元</a>' % (u - 1) if u > 1 else '<span></span>'
        next_html = '<a class="btn btn-sm btn-primary" href="unit-%02d.html">下一单元 →</a>' % (u + 1) if u < 20 else '<span></span>'
        note = '' if not any(miss.values()) else '<span class="hint" style="color:#b00">缺音：中文%d / 标准%d / 埃及%d</span>' % (miss['zh'], miss['std'], miss['egy'])
        page = (head('第 %d 单元 · %s' % (u, b['title']), 'Glossika 第 %d 单元，句 %d-%d 三语对照' % (u, lo + 1, hi))
            + header(book, u) + '<main class="wrap">\n' + crumbs(book, u)
            + '''<section class="section"><div class="section-head"><h2>第 ''' + str(u) + ''' 单元 · 句 ''' + str(lo + 1) + '''–''' + str(hi) + '''</h2>''' + note + '''</div>
<div class="g-tip">每句三种语言各占一行：中文 / 标准阿语 / 埃及阿语。点击中文听男声朗读，点击标准阿语或埃及阿语听原书真人录音；顶栏可切换显示原书罗马音。</div>
<div class="filter-bar"><input type="search" placeholder="检索本单元中文 / 阿语 / 罗马音……" oninput="filterSentences(this,'g-list','g-count')"><span style="font-size:12.5px;color:var(--ink-3)">显示 <strong id="g-count">50</strong> 句</span></div>
<div class="g-list" id="g-list">''' + ''.join(blocks) + '''</div>
<div class="g-nav">''' + prev_html + '''<a class="btn btn-sm" href="index.html">↑ 返回教材首页</a>''' + next_html + '''</div>
</section>
</main>
''' + footer())
        open(os.path.join(outdir, 'unit-%02d.html' % u), 'w', encoding='utf-8').write(page)
    print('F%d: built 21 pages -> %s' % (book, outdir), flush=True)

if __name__ == '__main__':
    for b in (1, 2, 3): build_book(b)
    print('ALL DONE')

"""Genre colour themes for the readable docs. apply_theme() swaps the default dark+mint palette."""
THEMES = {
 "ink-gold": dict(bg="#12100d",panel="#1b1813",panel2="#221e17",line="#332c21",line2="#4a3f2d",text="#efe7d8",text2="#bfb29a",text3="#9a8f78",accent="#d4a94f",accent2="#7fb5a2"),
 "noir-navy-red": dict(bg="#0b0f1a",panel="#121a2b",panel2="#17213a",line="#222f4d",line2="#30406a",text="#e6ebf5",text2="#a3aec6",text3="#8794b0",accent="#ff5a62",accent2="#f2c14e"),
 "sunset-duel": dict(bg="#140d09",panel="#1e140e",panel2="#261a12",line="#3a281b",line2="#533a27",text="#f4e6d4",text2="#c9ad8e",text3="#a58a6f",accent="#ff8a3d",accent2="#e8c26a"),
}
DEFAULT = {"#0d1117":"bg","#161f2b":"panel","#1b2635":"panel2","#263244":"line","#33435a":"line2",
           "#e8edf4":"text","#a7b3c4":"text2","#6d7b90":"text3","#4fd1b5":"accent","#f2b84b":"accent2"}
EXTRA = {
 "ink-gold": ".callout{border-color:color-mix(in srgb,#7fb5a2 60%,transparent)!important}strong{color:#fff8ea}.s.bad{border-color:#d9694f;color:#f3b9a8;background:rgba(217,105,79,.1)}",
 "noir-navy-red": ".s.bad{background:#e8474f;border-color:#e8474f;color:#0b0f1a}.s.bad small{color:#1f0508}.tag{background:var(--panel-2)!important;border:1px solid var(--line-2);color:var(--text-2)!important}.loop{color:#f2c14e!important}.s.hl small{color:var(--text-2)}",
 "sunset-duel": "strong{color:#fff6ea}.s.bad{border-color:#e0573a;color:#f6b49f;background:rgba(224,87,58,.1)}figure{background:var(--panel-2);padding:10px;border:1px solid var(--line-2);border-radius:14px}figure img{border:0!important;border-radius:8px;filter:brightness(.93) sepia(.08)}@media (max-width:600px){figure{padding:6px}}",
}
def apply_theme(html, name):
    p = THEMES[name]
    import re
    html = re.sub(r'(<text[^>]*fill=")#6d7b90', r'\1#a7b3c4', html)
    for old, key in DEFAULT.items():
        html = html.replace(old, p[key]).replace(old.upper(), p[key])
    html = html.replace("rgba(79,209,181,.12)", f"color-mix(in srgb,{p['accent']} 13%,transparent)")
    html = html.replace("rgba(242,184,75,.35)", f"color-mix(in srgb,{p['accent2']} 45%,transparent)")
    html = html.replace("rgba(242,184,75,.07)", f"color-mix(in srgb,{p['accent2']} 8%,transparent)")
    html = html.replace("</head>", f"<style>.s.hl small{{color:var(--text-2)}}{EXTRA[name]}</style></head>", 1)
    return html

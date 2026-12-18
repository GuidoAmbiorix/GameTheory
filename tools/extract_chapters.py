"""Extrae el texto de cada libro y lo divide por capítulo en work/<slug>/chNN.txt.

Cada capítulo se ubica buscando su título (normalizado) al inicio de una página,
después de las páginas del índice. El capítulo termina donde empieza el siguiente;
el último termina en `end` (notas, bibliografía o soluciones).
Uso: python tools/extract_chapters.py [slug ...]
"""
import json, os, re, sys, unicodedata
import pypdf

DL = r"C:\Users\gamparo\Downloads"
OUT = os.path.join(os.path.dirname(__file__), "..", "work")

def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()

BOOKS = {
    "thinking-strategically": dict(file="Thinking-strategically-the-competitive-edge-in-business-politics.pdf", skip=12, head=400, end="Notes", chapters=[
        ("0", "What Is Strategic Behavior"), ("1", "Ten Tales of Strategy"), ("2", "Anticipating Your Rival"), ("3", "Seeing through Your Rival"),
        ("4", "Resolving the Prisoners"), ("5", "Strategic Moves"), ("6", "Credible Commitments"), ("7", "Unpredictability"),
        ("8", "Brinkmanship"), ("9", "Cooperation and Coordination"), ("10", "The Strategy of Voting"), ("11", "Bargaining"),
        ("12", "Incentives"), ("13", "Case Studies")]),
    "strategy-of-conflict": dict(file="Strategy-of-Conflict.pdf", skip=6, head=250, end="APPENDIX A", chapters=[
        ("0", "PREFACE"), ("1", "THE RETARDED SCIENCE"), ("2", "AN ESSAY ON BARGAINING"), ("3", "BARGAINING, COMMUNICATION, AND LIMITED WAR"),
        ("4", "TOWARD A THEORY OF INTERDEPENDENT DECISION"), ("5", "ENFORCEMENT, COMMUNICATION, AND STRATEGIC MOVES"),
        ("6", "GAME THEORY AND EXPERIMENTAL RESEARCH"), ("7", "RANDOMIZATION OF PROMISES AND THREATS"),
        ("8", "THE THREAT THAT LEAVES SOMETHING TO CHANCE"), ("9", "THE RECIPROCAL FEAR OF SURPRISE ATTACK"),
        ("10", "SURPRISE ATTACK AND DISARMAMENT"), ("11", "APPENDIX A")]),
    "evolution-of-cooperation": dict(file="Axelrod_Robert_The_Evolution_of_Cooperation.pdf", skip=8, head=120, end="APPENDIX A", chapters=[
        ("1", "CHAPTER 1"), ("2", "CHAPTER 2"), ("3", "CHAPTER 3"), ("4", "CHAPTER 4"), ("5", "CHAPTER 5"),
        ("6", "CHAPTER 6"), ("7", "CHAPTER 7"), ("8", "CHAPTER 8"), ("9", "CHAPTER 9")]),
    "never-split-the-difference": dict(file="Never Split the Difference - Chris Voss.pdf", skip=5, head=80, end="APPENDIX", chapters=[
        (str(i), f"CHAPTER {i}") for i in range(1, 11)]),
    "influence": dict(file="The Psychology of Persuasion.pdf", skip=4, head=80, end="NOTES", chapters=[
        ("0", "Introduction"), ("1", "Chapter 1"), ("2", "Chapter 2"), ("3", "Chapter 3"), ("4", "Chapter 4"),
        ("5", "Chapter 5"), ("6", "Chapter 6"), ("7", "Chapter 7")]),
    "good-strategy-bad-strategy": dict(file="Good Strategy_Bad Strategy.pdf", skip=12, head=80, end="NOTES", chapters=[
        ("0", "INTRODUCTION"), ("1", "CHAPTER ONE"), ("2", "CHAPTER TWO"), ("3", "CHAPTER 3"), ("4", "CHAPTER FOUR"), ("5", "CHAPTER FIVE"),
        ("6", "CHAPTER SIX"), ("7", "CHAPTER SEVEN"), ("8", "CHAPTER EIGHT"), ("9", "CHAPTER NINE"), ("10", "CHAPTER TEN"),
        ("11", "CHAPTER ELEVEN"), ("12", "CHAPTER TWELVE"), ("13", "CHAPTER THIRTEEN"), ("14", "CHAPTER FOURTEEN"),
        ("15", "CHAPTER FIFTEEN"), ("16", "CHAPTER SIXTEEN"), ("17", "CHAPTER SEVENTEEN"), ("18", "CHAPTER EIGHTEEN")]),
    "48-laws-of-power": dict(file="The 48 Laws of Power.pdf", skip=6, head=60, end="BIBLIOGRAPHY", chapters=[
        ("0", "PREFACE")] + [(str(i), f"LAW {i} ") for i in range(1, 49)]),
    "dictators-handbook": dict(file="2013-manual_dictador.pdf", skip=6, head=80, end="Agradecimientos", chapters=[
        ("0", "Introducción Las reglas"), ("1", "1 Las reglas de la política"), ("2", "2 Llegar al poder"), ("3", "3 Mantenerse en el poder"),
        ("4", "4 Roba a los pobres"), ("5", "5 Ganando y gastando"), ("6", "6 Si la corrupción"), ("7", "7 La ayuda exterior"),
        ("8", "8 El pueblo en rebelión"), ("9", "9 La guerra, la paz"), ("10", "10 ")]),
}
# Osborne y Bonanno: por encabezado corrido "Chapter N." (más confiable que el título).
HEADER_BOOKS = {
    "osborne-intro-game-theory": dict(file="martin_j-_osborne-an_introduction_to_game_theory-oxford_university_press_usa2003.pdf", main_end=426, solutions_from=427),
    "bonanno-game-theory": dict(file="GT_book.pdf", main_end=634, solutions_from=None),
}

def pages_text(path):
    r = pypdf.PdfReader(path)
    return [(p.extract_text() or "") for p in r.pages]

def write(slug, key, pages, a, b, label):
    d = os.path.join(OUT, slug); os.makedirs(d, exist_ok=True)
    txt = "\n".join(f"=== p{i+1} ===\n{pages[i]}" for i in range(a, b))
    open(os.path.join(d, f"ch{int(key):02d}.txt" if key.isdigit() else f"{key}.txt"), "w", encoding="utf-8").write(txt)
    return {"chapter": key, "title": label, "pages": [a + 1, b], "chars": len(txt)}

def by_title(slug, cfg):
    pages = pages_text(os.path.join(DL, cfg["file"]))
    heads = [norm(p[:cfg["head"]]) for p in pages]
    starts = []
    for key, title in cfg["chapters"]:
        t = norm(title); prev = starts[-1][1] if starts else cfg["skip"]
        idx = next((i for i in range(prev, len(pages)) if t and t in heads[i] and i >= cfg["skip"]), None)
        starts.append((key, idx if idx is not None else prev, title, idx is None))
    endn = norm(cfg["end"]); last = starts[-1][1]
    end = next((i for i in range(last + 1, len(pages)) if endn in heads[i]), len(pages))
    out = []
    for j, (key, s, title, missing) in enumerate(starts):
        e = starts[j + 1][1] if j + 1 < len(starts) else end
        if key == starts[-1][0] and title == cfg["end"]:
            continue
        info = write(slug, key, pages, s, max(e, s + 1), title); info["notFound"] = missing; out.append(info)
    return out

def by_header(slug, cfg):
    pages = pages_text(os.path.join(DL, cfg["file"]))
    first = {}
    for i, p in enumerate(pages[: cfg["main_end"]]):
        m = re.search(r"Chapter (\d+)\.", p[:220])
        if m:
            n = int(m.group(1)); first.setdefault(n, i)
    nums = sorted(first)
    out = []
    for j, n in enumerate(nums):
        s = max(first[n] - 1, 0)
        e = (first[nums[j + 1]] - 1) if j + 1 < len(nums) else cfg["main_end"]
        out.append(write(slug, str(n), pages, s, e, f"Chapter {n}"))
    if cfg["solutions_from"]:
        sol = {}
        for i in range(cfg["solutions_from"] - 1, len(pages)):
            m = re.search(r"Chapter (\d+)\.", pages[i][:160])
            if m: sol.setdefault(int(m.group(1)), []).append(i)
        for n, idxs in sol.items():
            d = os.path.join(OUT, slug)
            txt = "\n".join(f"=== p{i+1} ===\n{pages[i]}" for i in idxs)
            open(os.path.join(d, f"sol{n:02d}.txt"), "w", encoding="utf-8").write(txt)
    return out

if __name__ == "__main__":
    want = set(sys.argv[1:])
    report = {}
    for slug, cfg in BOOKS.items():
        if want and slug not in want: continue
        report[slug] = by_title(slug, cfg)
    for slug, cfg in HEADER_BOOKS.items():
        if want and slug not in want: continue
        report[slug] = by_header(slug, cfg)
    os.makedirs(OUT, exist_ok=True)
    old = {}
    p = os.path.join(OUT, "index.json")
    if os.path.exists(p): old = json.load(open(p, encoding="utf-8"))
    old.update(report)
    json.dump(old, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for slug, chs in report.items():
        print(slug, [(c["chapter"], c["pages"], c.get("notFound", False)) for c in chs])

"""Kelime veri setini uygulamanın yüklediği kompakt JSON'a çevirir.

Kullanım: python3 scripts/prepare_vocab.py <vocab_de_tr.json> <çıktı.json>
"""
import json
import sys

LEVELS = ["A1", "A2", "B1", "B2", "C1"]


def compact(rec):
    out = {
        "id": rec["id"],
        "l": rec["lemma"],
        "lv": rec["level"],
        "p": rec["pos"],
        "tr": rec.get("tr") or [],
    }
    if rec.get("article"):
        out["a"] = rec["article"]
    if rec.get("plural"):
        out["pl"] = rec["plural"]
    v = rec.get("verb")
    if v:
        out["v"] = {
            "pr": v.get("praesens_3sg"),
            "pt": v.get("praeteritum_3sg"),
            "p2": v.get("partizip2"),
            "pf": v.get("perfekt_3sg"),
            "aux": v.get("aux"),
            "g": v.get("aux_source") == "rule",
        }
    ex = [{"de": e["de"], "en": e.get("en", "")} for e in (rec.get("examples") or [])[:2]]
    if ex:
        out["ex"] = ex
    if "tr_unverified" in (rec.get("flags") or []):
        out["u"] = 1
    return out


def main(src, dst):
    with open(src, encoding="utf-8") as f:
        data = json.load(f)
    rows = [compact(r) for r in data if r.get("level") in LEVELS and r.get("tr")]
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
    counts = {lv: sum(1 for r in rows if r["lv"] == lv) for lv in LEVELS}
    print(f"{len(rows)} kelime yazıldı: {counts}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])

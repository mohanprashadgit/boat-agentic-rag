"""Natural sales conversation, 16-category discovery, spec sanitization, and value ranking."""
from __future__ import annotations

import re
from typing import Any, Optional

from backend.ai.config import gemini_client, get_gemini_config
from backend.ai.schemas import ShoppingContext

# ---------------------------------------------------------------------------
# 1. Spec Sanitization & Verified Text Extraction
# ---------------------------------------------------------------------------

_MALFORMED_SPEC_RE = re.compile(
    r"^(?:0+\s*(?:h|hr|hrs|hours?|ms|mah|w|mm|db)?|000\s*h|unknown|none|not specified|n/a|not available|-+)$",
    re.I,
)


_CATEGORY_MAX_BATTERY_HOURS: dict[str, float] = {
    "Soundbars": 100.0,
    "Party Speakers": 100.0,
    "Wireless Speakers": 120.0,
    "True Wireless Earbuds": 200.0,
    "Headphones": 200.0,
    "Neckbands": 200.0,
    "Gaming Series": 200.0,
    "Limited Edition": 200.0,
    "Smart Watches": 1500.0,
    "Trimmers": 24.0,
    "Dashcams": 24.0,
    "Projectors": 24.0,
}


def sanitize_spec_value(
    key: str, raw: Any, category: Optional[str] = None, product_name: str = ""
) -> Optional[str]:
    """Return a clean spec string using category-aware validation, or None when malformed."""
    if raw is None:
        return None
    val = str(raw).strip()
    if not val or _MALFORMED_SPEC_RE.match(val):
        return None
    if key in ("battery_life", "playback_time", "normal_usage", "calling_time", "standby_time"):
        if category in ("Wired Earphones", "Chargers and Cables", "Accessories", "Power Banks"):
            return None
        m = re.search(r"(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)\b", val, re.I)
        if m:
            hrs = float(m.group(1))
            max_hrs = _CATEGORY_MAX_BATTERY_HOURS.get(category or "", 300.0)
            # Reject 0h, values above category physical bounds, or model numbers scraped as hours (e.g. Aavante 1200 -> 1200 h)
            if hrs <= 0 or hrs > max_hrs:
                return None
            num_token = str(int(hrs)) if hrs.is_integer() else str(hrs)
            if product_name and hrs >= 100 and re.search(rf"\b{re.escape(num_token)}\b", product_name):
                return None
        m_days = re.search(r"(\d+(?:\.\d+)?)\s*days?\b", val, re.I)
        if m_days and (float(m_days.group(1)) <= 0 or float(m_days.group(1)) > 60):
            return None
    if key == "gaming_latency":
        m = re.search(r"(\d+(?:\.\d+)?)\s*ms\b", val, re.I)
        if m and (float(m.group(1)) <= 0 or float(m.group(1)) > 500):
            return None
    return val


def enrich_specs_from_text(p: dict[str, Any], spec: dict[str, str]) -> dict[str, str]:
    """Extract only explicitly stated attributes from product name/highlights/description."""
    parts = [str(p.get("name") or "")]
    if p.get("highlights"):
        parts.extend(str(h) for h in p["highlights"])
    if p.get("description"):
        parts.append(str(p["description"])[:600])
    blob = " | ".join(parts)
    low = blob.lower()

    if "amoled" in low:
        spec.setdefault("display", "AMOLED")
        spec.setdefault("amoled", "Yes")
    elif re.search(r'\bhd\s+display\b|\b1\.\d+"\s*(?:\([^)]+\))?\s*hd\b', low):
        spec.setdefault("display", "HD Display")

    if re.search(r"\bsquare\b", low):
        spec.setdefault("dial_shape", "Square")
    elif re.search(r"\bround\b|\bcircular\b", low):
        spec.setdefault("dial_shape", "Round")

    if re.search(r"\bbluetooth\s*calling\b|\bbt\s*calling\b", low):
        spec.setdefault("bluetooth_calling", "Yes")
    if re.search(r"\bheart\s*rate\b", low):
        spec.setdefault("heart_rate", "Yes")
    if re.search(r"\bspo2\b|\bblood\s*oxygen\b", low):
        spec.setdefault("spo2", "Yes")
    if re.search(r"\bhealth\s*track|\bfitness\s*track|\bwellness\b|\bmulti.?sport", low):
        spec.setdefault("fitness_tracking", "Yes")
    if re.search(r"\benx\b|\benc\b|\bquad\s*mic", low):
        spec.setdefault("enc", "Yes (ENx)")
    if re.search(r"\b(\d+(?:\.\d+)?)\s*dB\s*(?:hybrid\s*)?anc\b", blob, re.I):
        m = re.search(r"\b(\d+(?:\.\d+)?)\s*dB\s*(?:hybrid\s*)?anc\b", blob, re.I)
        spec.setdefault("anc", f"{m.group(1)}dB ANC")
    elif re.search(r"\bactive\s*noise\s*cancel|\bhybrid\s*anc\b", low):
        spec.setdefault("anc", "Yes")

    # Distinguish playback time, normal usage, calling time, and standby time from verified text
    cat = p.get("category")
    pname = str(p.get("name") or "")
    m_play = re.search(r"\b(?:up\s*to\s*)?(\d{1,3})\s*(?:hours?|hrs?|h)\s*(?:of\s*)?(?:total\s*)?playback\b", low)
    if m_play:
        clean_play = sanitize_spec_value("playback_time", f"{m_play.group(1)} hours", cat, pname)
        if clean_play:
            spec.setdefault("playback_time", clean_play)
            spec.setdefault("battery_life", clean_play)

    m_norm = re.search(r"\b(?:up\s*to\s*)?(\d{1,2})\s*days?\s*(?:of\s*)?(?:normal\s*usage|battery\s*(?:life|backup))\b", low)
    if m_norm:
        spec.setdefault("normal_usage", f"{m_norm.group(1)} days")

    m_call = re.search(r"\b(?:up\s*to\s*)?(\d{1,2})\s*(?:days?|hours?|hrs?)\s*(?:with\s*)?(?:bt\s*calling|bluetooth\s*calling|calling)\b", low)
    if m_call:
        spec.setdefault("calling_time", m_call.group(0).strip())

    m_standby = re.search(r"\b(?:up\s*to\s*)?(\d{1,2})\s*days?\s*standby\b", low)
    if m_standby:
        spec.setdefault("standby_time", f"{m_standby.group(1)} days")

    if "gaming_latency" not in spec:
        m_lat = re.search(r"\b(\d{2,3})\s*ms\b", low)
        if m_lat and 10 <= int(m_lat.group(1)) <= 200:
            spec["gaming_latency"] = f"{m_lat.group(1)}ms"

    if "capacity" not in spec:
        m_cap = re.search(r"\b(\d{4,5})\s*mah\b", low)
        if m_cap:
            spec["capacity"] = f"{m_cap.group(1)}mAh"

    if "wattage" not in spec:
        m_w = re.search(r"\b(\d{1,3})\s*w\b(?:\s*(?:fast|pd|qc|rms|sound|output))?", low)
        if m_w and 5 <= int(m_w.group(1)) <= 1000:
            spec["wattage"] = f"{m_w.group(1)}W"

    if "wireless" not in spec and re.search(r"\bwireless\b|\bbluetooth\b|\btws\b", low):
        spec["wireless"] = "Yes"
    if "wired" not in spec and re.search(r"\bwired\b|\b3\.5\s*mm\b|\btype.?c\b", low):
        if p.get("category") in ("Headphones", "Wired Earphones", "Gaming Series"):
            spec["wired"] = "Yes"

    if re.search(r"\bmicrophone\b|\bbuilt.?in\s*mic\b|\bboom\s*mic\b|\bquad\s*mic\b|\bdual\s*mic\b", low):
        spec["microphone"] = "Yes"

    return spec


# ---------------------------------------------------------------------------
# 2. Deal Stock & Duplicate Listing Deduplication
# ---------------------------------------------------------------------------

_DEAL_STOCK_RE = re.compile(r"\bdeal\s*stock\b", re.I)


def _base_model_key(name: str) -> str:
    head = name.split("|")[0].lower()
    head = _DEAL_STOCK_RE.sub("", head)
    head = re.sub(r"[^a-z0-9]+", " ", head).strip()
    return head


def deduplicate_listings(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Collapse duplicate & Deal Stock listings unless Deal Stock is >₹100 cheaper."""
    grouped: dict[str, list[dict[str, Any]]] = {}
    for item in items:
        key = _base_model_key(item.get("name", "")) or item["product_id"]
        grouped.setdefault(key, []).append(item)

    result: list[dict[str, Any]] = []
    for group in grouped.values():
        if len(group) == 1:
            result.append(group[0])
            continue
        regular = [p for p in group if not _DEAL_STOCK_RE.search(p.get("name", ""))]
        deals = [p for p in group if _DEAL_STOCK_RE.search(p.get("name", ""))]
        if regular and deals:
            best_reg = min(regular, key=lambda p: p["price"])
            best_deal = min(deals, key=lambda p: p["price"])
            # Only keep Deal Stock if it offers a meaningful verified price advantage (> ₹100)
            if best_deal["price"] < best_reg["price"] - 100:
                result.append(best_deal)
            else:
                result.append(best_reg)
        else:
            result.append(min(group, key=lambda p: p["price"]))
    return result


# ---------------------------------------------------------------------------
# 3. 16-Category Dynamic Product Discovery Questions
# ---------------------------------------------------------------------------

_ANY_SKIP_RE = re.compile(
    r"^(?:any|anything|surprise\s*me|whatever|skip|no\s*preference|edhuvum|paravala|onnum\s*illa|all\s*features?)$",
    re.I,
)


def is_any_or_skip(text: str) -> bool:
    return bool(_ANY_SKIP_RE.match((text or "").strip()))


# Each category has ordered discovery questions: (slot_key, en_q, ta_q, tanglish_q, chips)
CATEGORY_QUESTIONS: dict[str, list[dict[str, Any]]] = {
    "Smart Watches": [
        {
            "key": "dial_shape",
            "en": "Nice choice! Would you prefer a **square dial** or a **round dial** smartwatch?",
            "ta": "நல்ல தேர்வு! **Square dial** பிடிக்குமா அல்லது **Round dial** வாட்ச் வேண்டுமா?",
            "tanglish": "Nice choice! **Square dial** pudikuma illa **Round dial** watch venuma?",
            "chips": [
                {"label": "Square dial", "value": "Square dial", "icon": "watch"},
                {"label": "Round dial", "value": "Round dial", "icon": "watch"},
                {"label": "Any dial", "value": "Any dial", "icon": "sparkles"},
            ],
        },
        {
            "key": "watch_priority",
            "en": "What matters most — **health tracking**, **Bluetooth calling**, **AMOLED display**, or **long battery**?",
            "ta": "**Health tracking**, **Bluetooth calling**, **AMOLED display**, அல்லது **நீண்ட பேட்டரி** — எது முக்கியம்?",
            "tanglish": "**Health tracking**, **Bluetooth calling**, **AMOLED display**, **battery** — ethuku priority kudukanum?",
            "chips": [
                {"label": "Health tracking", "value": "Health tracking", "icon": "heart"},
                {"label": "BT Calling", "value": "Bluetooth calling", "icon": "phone"},
                {"label": "AMOLED", "value": "AMOLED display", "icon": "sparkles"},
                {"label": "All features", "value": "All features", "icon": "check"},
            ],
        },
    ],
    "Headphones": [
        {
            "key": "connectivity",
            "en": "Would you like **wireless Bluetooth** headphones or **wired** headphones?",
            "ta": "**Wireless Bluetooth** ஹெட்போன் வேண்டுமா அல்லது **Wired** ஹெட்போன் வேண்டுமா?",
            "tanglish": "**Wireless Bluetooth** headphones venuma illa **Wired** headphones ah?",
            "chips": [
                {"label": "Wireless", "value": "Wireless", "icon": "bluetooth"},
                {"label": "Wired", "value": "Wired", "icon": "headphones"},
                {"label": "Any", "value": "Any", "icon": "sparkles"},
            ],
        },
        {
            "key": "headphone_use",
            "en": "What will you use them mainly for — **music**, **gaming**, **calls/office**, or **ANC**?",
            "ta": "முக்கியமாக எதற்காக — **இசை**, **கேமிங்**, **கால்/அலுவலகம்**, அல்லது **ANC**?",
            "tanglish": "Main ah ethuku use pannuveenga — **music**, **gaming**, **calls**, illa **ANC**?",
            "chips": [
                {"label": "Music", "value": "Music", "icon": "music"},
                {"label": "Gaming", "value": "Gaming", "icon": "gamepad"},
                {"label": "Calls & Office", "value": "Calls", "icon": "phone"},
                {"label": "ANC", "value": "ANC", "icon": "volume"},
            ],
        },
    ],
    "Gaming Series": [
        {
            "key": "gaming_use",
            "en": "Got it, gamer mode! Do you need **low-latency wireless earbuds/headphones** or a **wired gaming headset with mic**?",
            "ta": "கேமிங்! **Low-latency wireless** வேண்டுமா அல்லது **Mic உடன் கூடிய Wired gaming headset** வேண்டுமா?",
            "tanglish": "Super! **Low-latency wireless** venuma illa **mic irukura wired gaming headset** venuma?",
            "chips": [
                {"label": "Wireless low-latency", "value": "Wireless low latency", "icon": "gamepad"},
                {"label": "Wired with mic", "value": "Wired with microphone", "icon": "mic"},
                {"label": "Any gaming gear", "value": "Any", "icon": "sparkles"},
            ],
        },
    ],
    "True Wireless Earbuds": [
        {
            "key": "earbud_use",
            "en": "What is your main use for the earbuds — **daily music**, **clear calls (ENx)**, **gym/workouts**, or **ANC**?",
            "ta": "இயர்பட்ஸ் எதற்காக — **இசை**, **தெளிவான கால் (ENx)**, **ஜிம்/உடற்பயிற்சி**, அல்லது **ANC**?",
            "tanglish": "Earbuds main ah ethuku — **music**, **clear calls**, **gym/workout**, illa **ANC**?",
            "chips": [
                {"label": "Music & Bass", "value": "Music", "icon": "music"},
                {"label": "Clear Calls", "value": "Calls", "icon": "phone"},
                {"label": "Gym / Sweatproof", "value": "Gym", "icon": "heart"},
                {"label": "ANC", "value": "ANC", "icon": "volume"},
            ],
        },
    ],
    "Wireless Speakers": [
        {
            "key": "speaker_use",
            "en": "Will you use this speaker **indoors at home** or **outdoors / travel** (water-resistant + portable)?",
            "ta": "ஸ்பீக்கரை **வீட்டுக்குள்** பயன்படுத்துவீர்களா அல்லது **வெளியே / பயணத்திற்கு** வேண்டுமா?",
            "tanglish": "Speaker **indoor** use ah illa **outdoor / travel** ku water-resistant portable venuma?",
            "chips": [
                {"label": "Indoor / Room", "value": "Music", "icon": "home"},
                {"label": "Outdoor / Travel", "value": "Outdoor party", "icon": "volume"},
                {"label": "Long Battery", "value": "Long battery", "icon": "battery"},
            ],
        },
    ],
    "Party Speakers": [
        {
            "key": "party_use",
            "en": "Planning a party! Do you need **high-wattage bass**, **water resistance**, or **portable battery backup**?",
            "ta": "பார்ட்டி ஸ்பீக்கரில் **அதிக Bass**, **Water resistance**, அல்லது **பேட்டரி** எது முக்கியம்?",
            "tanglish": "Party speaker la **heavy bass**, **water resistance**, illa **battery backup** — ethu mukkiyam?",
            "chips": [
                {"label": "Heavy Bass", "value": "Party", "icon": "volume"},
                {"label": "Water Resistant", "value": "Water resistance", "icon": "droplets"},
                {"label": "Any Party Speaker", "value": "Any", "icon": "sparkles"},
            ],
        },
    ],
    "Soundbars": [
        {
            "key": "soundbar_use",
            "en": "For your TV or room setup, do you want a **compact Bluetooth soundbar** or a **high-wattage home theatre soundbar**?",
            "ta": "TV-க்கு **Compact Bluetooth soundbar** வேண்டுமா அல்லது **அதிக Wattage home theatre** வேண்டுமா?",
            "tanglish": "TV setup ku **compact Bluetooth soundbar** venuma illa **high-wattage home theatre** ah?",
            "chips": [
                {"label": "Compact Bluetooth", "value": "Music", "icon": "tv"},
                {"label": "High Wattage", "value": "Party", "icon": "volume"},
                {"label": "Show all", "value": "Any", "icon": "sparkles"},
            ],
        },
    ],
    "Neckbands": [
        {
            "key": "neckband_use",
            "en": "For a neckband, is your priority **gym/running**, **all-day calls**, or **fast charging & battery**?",
            "ta": "நெக்பேண்டில் **ஜிம்/உடற்பயிற்சி**, **கால்**, அல்லது **Fast charging & battery** எது முக்கியம்?",
            "tanglish": "Neckband la **gym/running**, **calls**, illa **fast charging & battery** — ethu venum?",
            "chips": [
                {"label": "Gym / Sweatproof", "value": "Gym", "icon": "heart"},
                {"label": "Calls (ENx)", "value": "Calls", "icon": "phone"},
                {"label": "Long Battery", "value": "Long battery", "icon": "battery"},
            ],
        },
    ],
    "Wired Earphones": [
        {
            "key": "wired_use",
            "en": "Do you need a **3.5mm jack** or **Type-C** wired earphone, and is it for **music** or **calls**?",
            "ta": "**3.5mm jack** வேண்டுமா **Type-C** வேண்டுமா? இசைக்கா அல்லது கால்களுக்கா?",
            "tanglish": "**3.5mm jack** venuma illa **Type-C** wired earphone ah? Music or calls?",
            "chips": [
                {"label": "Music & Bass", "value": "Music", "icon": "music"},
                {"label": "Calls & Mic", "value": "Calls", "icon": "mic"},
                {"label": "Any Wired", "value": "Any", "icon": "sparkles"},
            ],
        },
    ],
    "Power Banks": [
        {
            "key": "power_need",
            "en": "What capacity do you need — **10,000mAh** (compact) or **20,000mAh** (multi-charge), or **fast charging**?",
            "ta": "**10,000mAh** (சிறியது) வேண்டுமா அல்லது **20,000mAh** (அதிக சார்ஜ்) வேண்டுமா?",
            "tanglish": "**10,000mAh** compact venuma illa **20,000mAh** heavy backup venuma?",
            "chips": [
                {"label": "10,000mAh", "value": "10000mAh", "icon": "battery"},
                {"label": "20,000mAh", "value": "20000mAh", "icon": "battery"},
                {"label": "Fast Charging", "value": "Fast charging", "icon": "zap"},
            ],
        },
    ],
    "Chargers and Cables": [
        {
            "key": "charger_need",
            "en": "What are you charging — **Type-C phone/laptop**, **iPhone/Lightning**, or do you need a **fast wall adapter**?",
            "ta": "**Type-C**, **Lightning**, அல்லது **Fast wall adapter** — எது தேவை?",
            "tanglish": "**Type-C cable**, **Lightning**, illa **fast wall adapter** — ethu venum?",
            "chips": [
                {"label": "Fast Adapter", "value": "Fast charging", "icon": "zap"},
                {"label": "Type-C Cable", "value": "Type-C", "icon": "cable"},
                {"label": "Show all", "value": "Any", "icon": "sparkles"},
            ],
        },
    ],
    "Limited Edition": [
        {
            "key": "limited_need",
            "en": "Looking at boAt Limited Edition! Do you prefer **earbuds**, **headphones**, or a **smartwatch**?",
            "ta": "Limited Edition-ல் **Earbuds**, **Headphones**, அல்லது **Smartwatch** எது வேண்டும்?",
            "tanglish": "Limited Edition la **earbuds**, **headphones**, illa **smartwatch** ethu paakalam?",
            "chips": [
                {"label": "Show Limited Edition", "value": "Any", "icon": "sparkles"},
                {"label": "Under ₹2,000", "value": "Under ₹2,000", "icon": "tag"},
            ],
        },
    ],
    "Dashcams": [
        {
            "key": "dashcam_need",
            "en": "Are you looking for a **front + cabin/rear dashcam** or a **compact 1080p/2K car dashcam**?",
            "ta": "காருக்கு **Compact dashcam** வேண்டுமா? பட்ஜெட் எவ்வளவு?",
            "tanglish": "Car dashcam la unga budget enna sir/madam? Illa available models kaatava?",
            "chips": [
                {"label": "Show Dashcams", "value": "Any", "icon": "camera"},
            ],
        },
    ],
    "Trimmers": [
        {
            "key": "trimmer_need",
            "en": "Looking for a **beard/stubble trimmer** or **full-body waterproof groomer**?",
            "ta": "**Beard trimmer** வேண்டுமா அல்லது **Waterproof groomer** வேண்டுமா?",
            "tanglish": "**Beard trimmer** venuma illa **waterproof groomer** ah?",
            "chips": [
                {"label": "Show Trimmers", "value": "Any", "icon": "sparkles"},
            ],
        },
    ],
    "Projectors": [
        {
            "key": "projector_need",
            "en": "Looking for a **portable home cinema projector**? What's your rough budget?",
            "ta": "**Home cinema projector** பார்க்கிறீர்களா? உங்கள் பட்ஜெட் எவ்வளவு?",
            "tanglish": "**Home cinema projector** paakureengala? Budget evlo iruku?",
            "chips": [
                {"label": "Show Projectors", "value": "Any", "icon": "tv"},
            ],
        },
    ],
    "Accessories": [
        {
            "key": "accessory_need",
            "en": "Which accessory do you need — **watch strap**, **case/cover**, or **eartips**?",
            "ta": "**Watch strap**, **Case/cover**, அல்லது **Eartips** — எது வேண்டும்?",
            "tanglish": "**Watch strap**, **case/cover**, illa **eartips** — ethu venum?",
            "chips": [
                {"label": "Watch Strap", "value": "Strap", "icon": "watch"},
                {"label": "Show all", "value": "Any", "icon": "sparkles"},
            ],
        },
    ],
}


def next_discovery_question(ctx: ShoppingContext, is_vague_start: bool) -> Optional[str]:
    """Decide if one helpful discovery question should be asked, or None to recommend directly."""
    if ctx.pending_upgrade:
        return None
    if ctx.occasion:
        if not ctx.recipient and "recipient" not in ctx.asked_questions:
            return "recipient"
        if not ctx.category and not ctx.use_case and "interests" not in ctx.asked_questions:
            return "interests"
        if not ctx.category and ctx.max_price is None and not ctx.no_limit and "budget" not in ctx.asked_questions:
            return "budget"
        if not ctx.category and "category" not in ctx.asked_questions:
            return "category"
    if not ctx.category:
        return "category"

    # If user already gave budget OR specific non-use-case features, recommend directly
    if ctx.max_price is not None or ctx.no_limit or (ctx.features and not (ctx.occasion and ctx.category == "Smart Watches" and not ctx.dial_shape)):
        return None
    if not is_vague_start and not (ctx.occasion and ctx.category):
        return None

    cat_qs = CATEGORY_QUESTIONS.get(ctx.category, [])
    for q in cat_qs:
        k = q["key"]
        if k in ctx.asked_questions:
            continue
        if k == "dial_shape" and ctx.dial_shape:
            continue
        if k == "connectivity" and ctx.connectivity:
            continue
        if ctx.use_case and k in ("headphone_use", "earbud_use", "speaker_use", "neckband_use", "wired_use", "gaming_use", "party_use"):
            continue
        return k
    return None


def build_clarification_payload(ctx: ShoppingContext, lang: str) -> tuple[str, list[str], list[dict[str, str]]]:
    """Return (natural_question, follow_up_chips, preference_chips) for ctx.pending."""
    p = ctx.pending or "category"
    lkey = "ta" if lang == "Tamil" else "tanglish" if lang == "Tanglish" else "en"
    rec = ctx.recipient

    if p == "recipient":
        text = {
            "en": "Lovely! Who are you buying this gift for?",
            "ta": "அருமை! இந்தப் பரிசு யாருக்காக வாங்குகிறீர்கள்?",
            "tanglish": "Super! Indha gift yaarukaga vaangureenga?",
        }[lkey]
        chips = [
            {"label": "Amma / Mom", "value": "My mother", "icon": "heart"},
            {"label": "Appa / Dad", "value": "My dad", "icon": "heart"},
            {"label": "Sister / Brother", "value": "My sister", "icon": "gift"},
            {"label": "Friend / Partner", "value": "A friend", "icon": "gift"},
        ]
        return text, [c["value"] for c in chips], chips

    if p == "interests":
        who_ta = f"{rec}க்கு" if rec else "அவர்களுக்கு"
        who_tg = f"{rec.title()} ku" if rec else "avangalukku"
        who_en = rec if rec else "them"
        text = {
            "en": f"Nice! What would {who_en} enjoy most — **music/earbuds**, **fitness & health smartwatch**, **gaming**, or a **speaker**?",
            "ta": f"சரி! {who_ta} **இசை (Headphones/Earbuds)** பிடிக்குமா, இல்ல **Fitness Smartwatch** பயனுள்ளதாக இருக்குமா?",
            "tanglish": f"Super sir! {who_tg} **music** pudikuma illa **fitness & health tracking ku smartwatch** useful ah irukuma?",
        }[lkey]
        chips = [
            {"label": "Music", "value": "Music", "icon": "music"},
            {"label": "Smartwatch / Fitness", "value": "Fitness smartwatch", "icon": "watch"},
            {"label": "Gaming", "value": "Gaming", "icon": "gamepad"},
            {"label": "Speaker", "value": "Outdoor parties", "icon": "volume"},
        ]
        return text, [c["value"] for c in chips], chips

    if p == "budget":
        text = {
            "en": "Got it! What budget range are you comfortable with?",
            "ta": "சரிங்க! உங்கள் பட்ஜெட் எவ்வளவு இருந்தால் சரியாக இருக்கும்?",
            "tanglish": "Perfect! Unga budget evlo kulla irundha nalla irukum?",
        }[lkey]
        chips = [
            {"label": "Under ₹1,000", "value": "Under ₹1,000", "icon": "tag"},
            {"label": "Under ₹2,000", "value": "Under ₹2,000", "icon": "tag"},
            {"label": "Under ₹3,000", "value": "Under ₹3,000", "icon": "tag"},
            {"label": "No limit", "value": "No limit", "icon": "sparkles"},
        ]
        return text, [c["value"] for c in chips], chips

    if p == "category":
        text = {
            "en": "I'd love to help! Which boAt product are you looking for today?",
            "ta": "நிச்சயம் உதவுகிறேன்! எந்த boAt பொருள் பார்க்கிறீர்கள்?",
            "tanglish": "Sure sir! Innaiku enna boAt product paakureenga?",
        }[lkey]
        chips = [
            {"label": "Smart watches", "value": "Smart watches", "icon": "watch"},
            {"label": "Earbuds", "value": "Earbuds", "icon": "headphones"},
            {"label": "Headphones", "value": "Headphones", "icon": "headphones"},
            {"label": "Speakers", "value": "Speakers", "icon": "volume"},
        ]
        return text, [c["value"] for c in chips], chips

    # Category-specific question
    for cat_qs in CATEGORY_QUESTIONS.values():
        for q in cat_qs:
            if q["key"] == p:
                chips = q["chips"]
                return q[lkey], [c["value"] for c in chips], chips

    return "What would you like to explore?", ["Smart watches", "Earbuds", "Headphones", "Speakers"], []


# ---------------------------------------------------------------------------
# 4. Value-First Ranking, Fit Labels & Optional Upgrade Detection
# ---------------------------------------------------------------------------

def assign_fit_labels(cards: list[dict[str, Any]], ctx: ShoppingContext) -> None:
    """Assign meaningful sales labels ('Best Overall Match', 'Value for Money', 'Budget Pick')."""
    if not cards:
        return
    if len(cards) == 1:
        cards[0]["fit_label"] = "Best Overall Match"
        return
    cards[0]["fit_label"] = "Best Overall Match"
    cheapest = min(cards, key=lambda c: c["price"])
    for c in cards[1:]:
        if c["product_id"] == cheapest["product_id"]:
            c["fit_label"] = "Budget Pick"
        elif not c.get("fit_label"):
            c["fit_label"] = "Value for Money"


def find_verified_upgrade(
    all_candidates: list[dict[str, Any]],
    shown_cards: list[dict[str, Any]],
    ctx: ShoppingContext,
    verify_fn: Any,
) -> Optional[dict[str, Any]]:
    """Find a genuinely better verified product ₹200–₹500 above max_price, if TiDB supports it."""
    if ctx.max_price is None or ctx.allow_above_budget or ctx.sort_cheapest or not shown_cards:
        return None
    low_bound = ctx.max_price + 1
    high_bound = ctx.max_price + 500
    best_shown_score = max(
        (
            (1 if "amoled" in str(p.get("specifications", {})).lower() else 0)
            + (1 if "anc" in p.get("specifications", {}) else 0)
            + (float(p.get("rating") or 0) / 5.0)
        )
        for p in shown_cards
    )

    upgrade_ctx = ctx.model_copy(update={"min_price": low_bound, "max_price": high_bound, "exclusive": False})
    best_up = None
    best_benefit = ""
    for raw in all_candidates:
        item, reason = verify_fn(raw, upgrade_ctx)
        if reason or not item:
            continue
        extra = round(item["price"] - ctx.max_price)
        if not (150 <= extra <= 500):
            continue
        spec = item.get("specifications") or {}
        benefits = []
        if spec.get("display") == "AMOLED" and not any(
            (s.get("specifications") or {}).get("display") == "AMOLED" for s in shown_cards
        ):
            benefits.append("verified AMOLED display")
        if spec.get("anc") and not any((s.get("specifications") or {}).get("anc") for s in shown_cards):
            benefits.append(f"verified {spec['anc']}")
        if item.get("rating") and float(item["rating"]) >= 4.5 and (
            (1 if spec.get("display") == "AMOLED" else 0) + (1 if spec.get("anc") else 0) + float(item["rating"]) / 5.0
        ) > best_shown_score + 0.3:
            benefits.append(f"{item['rating']}★ rating")
        if benefits:
            best_up = item
            best_benefit = " & ".join(benefits[:2])
            break

    if not best_up:
        return None
    return {
        "product_id": best_up["product_id"],
        "name": best_up["name"],
        "price": best_up["price"],
        "extra_cost": round(best_up["price"] - ctx.max_price),
        "benefit": best_benefit,
    }


def build_requirement_summary(ctx: ShoppingContext) -> list[dict[str, str]]:
    """Build compact requirement summary chips for the UI."""
    items: list[dict[str, str]] = []
    if ctx.recipient:
        items.append({"key": "For", "value": ctx.recipient.title(), "icon": "heart"})
    if ctx.category:
        items.append({"key": "Category", "value": ctx.category, "icon": "tag"})
    if ctx.max_price is not None:
        items.append({"key": "Budget", "value": f"≤ ₹{int(ctx.max_price):,}", "icon": "wallet"})
    if ctx.dial_shape and ctx.dial_shape != "any":
        items.append({"key": "Dial", "value": ctx.dial_shape.title(), "icon": "watch"})
    if ctx.connectivity and ctx.connectivity != "any":
        items.append({"key": "Type", "value": ctx.connectivity.title(), "icon": "bluetooth"})
    if ctx.use_case:
        items.append({"key": "Use", "value": ctx.use_case.title(), "icon": "sparkles"})
    for f in ctx.features[:3]:
        items.append({"key": "Feature", "value": f.replace("_", " ").title(), "icon": "check"})
    return items


# ---------------------------------------------------------------------------
# 5. Natural Sales Answer Generation (Gemini + Honest Deterministic Fallback)
# ---------------------------------------------------------------------------

def generate_sales_answer(
    query: str,
    lang: str,
    ctx: ShoppingContext,
    cards: list[Any],
    kind: str,
    upgrade_offer: Optional[dict[str, Any]] = None,
    comp_verdict: str = "",
) -> tuple[str, dict[str, Any]]:
    """Generate warm, natural, strictly grounded sales copy via Gemini (with deterministic fallback)."""
    cfg = get_gemini_config()
    tok = {"model": cfg["model"], "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0, "gemini_called": False}

    if cfg["configured"] and cards:
        prod_lines = []
        for i, p in enumerate(cards, 1):
            specs_str = ", ".join(f"{k.replace('_', ' ')}: {v}" for k, v in list((p.specifications or {}).items())[:6])
            prod_lines.append(
                f"[{i}] {p.name} | Price: ₹{int(p.price):,}"
                + (f" | Fit: {p.fit_label}" if getattr(p, "fit_label", None) else "")
                + (f" | Rating: {p.rating}★" if p.rating else "")
                + (f" | Specs: {specs_str}" if specs_str else "")
                + (f" | Why: {p.recommendation_reason}" if p.recommendation_reason else "")
            )
        up_text = ""
        if upgrade_offer:
            up_text = (
                f"\nOPTIONAL VERIFIED UPGRADE (do NOT list as main pick, just mention politely and ask permission): "
                f"{upgrade_offer['name']} at ₹{int(upgrade_offer['price']):,} (+₹{upgrade_offer['extra_cost']} above budget) "
                f"with {upgrade_offer['benefit']}."
            )
        verdict_text = f"\nCOMPARISON VERDICT: {comp_verdict}" if comp_verdict else ""
        prompt = (
            f"Customer Language: {lang}\n"
            f"Response Type: {kind}\n"
            f"Customer Context: recipient={ctx.recipient}, occasion={ctx.occasion}, category={ctx.category}, "
            f"budget={ctx.max_price}, use_case={ctx.use_case}, dial={ctx.dial_shape}, connectivity={ctx.connectivity}, features={ctx.features}\n"
            f"Customer Message: {query}\n\n"
            f"<VERIFIED_PRODUCTS>\n" + "\n".join(prod_lines) + "\n</VERIFIED_PRODUCTS>"
            + up_text
            + verdict_text
            + "\n\nINSTRUCTIONS:\n"
            "1. Respond warmly like a friendly boAt sales executive in the exact Customer Language (English, Tamil, or natural Tanglish).\n"
            "2. Keep the opening concise (1-2 sentences) acknowledging preferences. Do NOT repeat full product descriptions above cards.\n"
            "3. Product cards below show every name, price, reason and specification. Give one sentence about the customer preference and avoid repeating the cards.\n"
            "4. For 'details' responses, also state clearly whether it meets the customer's previous budget/feature requirements, plus key pros and any unavailable specs.\n"
            "5. Never invent specs, discounts, or urgency."
        )
        res = gemini_client.generate(prompt, temperature=0.3, max_output_tokens=550)
        tok.update(
            gemini_called=True,
            prompt_tokens=res.prompt_tokens,
            completion_tokens=res.completion_tokens,
            total_tokens=res.total_tokens,
        )
        if res.ok and res.text.strip():
            return res.text + ("\n\n" + "\n".join(f"- **{p.name}** [{i}]" for i, p in enumerate(cards, 1)) if kind != "comparison" else ""), tok

    # Natural deterministic fallback (used when GEMINI_API_KEY is unset in tests or offline)
    if kind == "comparison":
        if lang == "Tanglish":
            intro = f"Ungalukkaga indha {len(cards)} verified options-ah compare panniruken:"
        elif lang == "Tamil":
            intro = f"உங்களுக்காக இந்த {len(cards)} தயாரிப்புகளை ஒப்பிட்டுள்ளேன்:"
        else:
            intro = f"Here's how these {len(cards)} verified boAt options compare for your needs:"
        return f"{intro} {comp_verdict}".strip(), tok

    lines = []
    for i, p in enumerate(cards, 1):
        label = f" ({p.fit_label})" if getattr(p, "fit_label", None) else ""
        why = f" — {p.recommendation_reason}" if p.recommendation_reason else ""
        lines.append(f"- **{p.name}**{label} · ₹{int(p.price):,}{why} [{i}]")

    who_en = f" for {ctx.recipient}" if ctx.recipient else ""
    who_ta = f" {ctx.recipient}க்கு" if ctx.recipient else ""
    who_tg = f" {ctx.recipient.title()} ku" if ctx.recipient else ""
    bud_en = f" within ₹{int(ctx.max_price):,}" if ctx.max_price else ""
    bud_ta = f" ₹{int(ctx.max_price):,}க்குள்" if ctx.max_price else ""
    bud_tg = f" ₹{int(ctx.max_price):,} kulla" if ctx.max_price else ""
    if lang == "Tanglish":
        header = f"Super!{who_tg}{bud_tg} unga requirements-ku best-ah suit aagura boAt options idho:"
    elif lang == "Tamil":
        header = f"சிறப்பு!{who_ta}{bud_ta} உங்கள் தேவைக்கு பொருத்தமான boAt தேர்வுகள்:"
    else:
        header = f"Great choice! Here are the best verified boAt options{who_en}{bud_en}:"

    out = header + "\n\n" + "\n".join(lines)
    if upgrade_offer:
        if lang == "Tanglish":
            out += f"\n\nInnum ₹{upgrade_offer['extra_cost']} extra spend panna, **{upgrade_offer['name']}** ({upgrade_offer['benefit']}) kidaikum — no pressure, compare pannalama?"
        elif lang == "Tamil":
            out += f"\n\nஇன்னும் ₹{upgrade_offer['extra_cost']} கூடுதலாக செலவிட்டால் **{upgrade_offer['name']}** ({upgrade_offer['benefit']}) கிடைக்கும் — விருப்பமிருந்தால் ஒப்பிட்டுப் பார்க்கலாமா?"
        else:
            out += f"\n\nNo pressure at all — if you're open to spending ₹{upgrade_offer['extra_cost']} more, **{upgrade_offer['name']}** adds {upgrade_offer['benefit']}. Would you like to compare it?"
    return out, tok


def smart_follow_ups(
    ctx: ShoppingContext,
    kind: str,
    cards: list[Any],
    lang: str,
    upgrade_offer: Optional[dict[str, Any]] = None,
) -> list[str]:
    """Generate 3-5 context-aware follow-up chips from actual conversation state."""
    chips: list[str] = []
    if upgrade_offer and kind == "recommendation":
        chips.extend(["Yes, show upgrade", "Keep my budget"])

    if kind == "details" and cards:
        p = cards[0]
        chips.extend([
            f"Similar {p.category}" if p.category else "Similar products",
            "Compare with alternatives",
            "Battery & charging details",
            "Available colours & warranty",
        ])
        return chips[:4]

    if kind == "comparison":
        return ["First one details", "Second one details", "Cheapest option", "Compare all"]

    if len(cards) >= 3:
        chips.append("Compare all")
    elif len(cards) == 2:
        chips.append("Compare both")

    if cards:
        chips.append("First one details")

    cat = ctx.category or (cards[0].category if cards else None)
    if cat == "Smart Watches":
        if not ctx.dial_shape:
            chips.append("Square dial" if lang != "Tamil" else "Square dial வாட்ச்")
        if "amoled" not in ctx.features:
            chips.append("AMOLED display")
        if "bluetooth_calling" not in ctx.features:
            chips.append("Bluetooth calling")
    elif cat == "True Wireless Earbuds":
        if "anc" not in ctx.features:
            chips.append("With ANC")
        if "gaming_latency" not in ctx.features:
            chips.append("Low latency gaming")
    elif cat == "Headphones":
        if not ctx.connectivity:
            chips.append("Wireless only")
        if "anc" not in ctx.features:
            chips.append("With ANC")
    elif cat == "Power Banks":
        chips.extend(["20,000mAh capacity", "Fast charging"])
    elif cat in ("Wireless Speakers", "Party Speakers", "Soundbars"):
        chips.extend(["Longest battery", "Water resistant"])

    if not ctx.sort_cheapest and len(cards) > 1:
        chips.append("Cheapest")

    return list(dict.fromkeys(chips))[:4]

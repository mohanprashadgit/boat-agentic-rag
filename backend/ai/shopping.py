"""Structured shopping intent, deterministic catalog checks and comparison evidence."""
from __future__ import annotations

import re
from collections import Counter

from pydantic import ValidationError
from backend.ai.config import gemini_client, get_gemini_config
from backend.ai.schemas import IntentDelta, ShoppingContext
from backend.ai import sales, tools

# Category metadata alone is insufficient: the watch feed also contains plans and cables.
TYPES = {
    "Smart Watches": r"watch|wave\b|lunar|storm|cosmos|ultima|xtend|enigma|wanderer|xplor|matrix|vertex|flash\b|blaze\b",
    "True Wireless Earbuds": r"ear\s*buds?|earpods?|airdop|tws|true wireless|in.ear pods",
    "Headphones": r"headphones?|headsets?|over.ear|on.ear|rockerz (?:plus )?[456]\d\d|nirva[n]+\w* 75",
    "Neckbands": r"neckband|rockerz (?:1|2|3)\d\d|wireless earphones",
    "Wireless Speakers": r"speaker|stone |blitz |rugby",
    "Party Speakers": r"speaker|party\s*pal",
    "Soundbars": r"soundbar|aavante|sound bar",
    "Power Banks": r"power\s*bank|energyshroom",
    "Wired Earphones": r"wired earphone|bassheads",
    "Gaming Series": r"gaming|immortal|earbuds|headphones",
    "Dashcams": r"dash\s*cam", "Trimmers": r"trimmer|shaver",
    "Projectors": r"projector", "Chargers and Cables": r"charger|cable|adapter",
    "Accessories": r"strap|case|cover|pouch|accessor|ear tips",
    "Limited Edition": r"limited|edition|marvel|dc|superman|batman|iron\s*man|captain|naruto|anime|earbuds|headphones|watch",
}
BLOCK = r"subscription|membership|standalone crest|crest ai (?:pack|plan|\(test)|sizing kit|gift card|extended warranty|protection plan|replacement|service plan|software license|monthly plan"
ALIASES = {
    "Smart Watches": r"smart\s*w[aot]?t?ch|wacth|wach\b|watc[h]?es|wtch|wotch|கடிகாரம்|வாட்ச்|கைக்கடிகார",
    "True Wireless Earbuds": r"ear\s*bu?d|earbds|earpods?|airdope|இயர்பட்|இயர்பட்ஸ்|காதுமொட்டு",
    "Headphones": r"head\s*ph[o]?nes?|hedphones?|headset|ஹெட்போன்",
    "Party Speakers": r"party\s*speaker|partypal",
    "Wireless Speakers": r"speaker|ஸ்பீக்கர்|ஒலிபெருக்கி",
    "Neckbands": r"neck\s*band|நெக்பேண்ட்",
    "Power Banks": r"power\s*bank", "Soundbars": r"sound\s*bar",
    "Wired Earphones": r"wired earphone", "Dashcams": r"dash\s*cam",
    "Trimmers": r"trimmer", "Projectors": r"projector",
    "Chargers and Cables": r"charger|cable|adapter", "Accessories": r"strap|cover|replacement case",
    "Limited Edition": r"limited\s*edition",
}
FEATURES = {
    "water_resistance": r"water[\s-]*(?:resis|proof|repel)|sweat.?proof|தண்ணீர்|நீர்ப்புகா|நீர் எதிர்ப்பு|thanni|தண்ணி|நீர்த்",
    "anc": r"\banc\b|active noise|noise cancel",
    "enc": r"\benc\b|\benx\b",
    "gps": r"\bgps\b", "heart_rate": r"heart.?rate|இதய துடிப்பு",
    "spo2": r"spo2|blood oxygen", "amoled": r"amoled",
    "bluetooth_calling": r"bluetooth call|bt call|calling watch",
    "fast_charging": r"fast charg|asap charg", "gaming_latency": r"low latency|gaming mode",
    "sleep_tracking": r"sleep track", "fitness_tracking": r"fitness track|health track|step count",
    "battery_life": r"long battery|battery backup",
}
CHIPS = {
    "recipient": ("Who is the gift for?", ["My sister", "My dad", "A friend", "My partner"]),
    "budget": ("How much would you like to spend?", ["Under ₹1,000", "Under ₹2,000", "Under ₹3,000", "No limit"]),
    "interests": ("What do they enjoy most?", ["Music", "Fitness", "Gaming", "Outdoor parties"]),
    "category": ("What kind of product would you like?", ["Smart watches", "Earbuds", "Headphones", "Speakers"]),
}


def category(q):
    explicit = next((k for k, pat in ALIASES.items() if re.search(pat, q)), None)
    if explicit:
        return explicit
    if re.search(r"\b(gaming|party|outdoor)\b", q) and not re.search("immortal|stone|rockerz|watch", q):
        return None
    return tools.extract_category_hint(q)


_RECIPIENT_STOPWORDS = {
    "why", "what", "how", "when", "where", "who", "which", "need", "know", "dont", "don't",
    "budget", "suggest", "something", "leave", "forget", "many", "questions", "asking",
    "ethuku", "eduku", "unakku", "theriyala", "theriyadhu", "virupam", "viruppam", "illa",
    "illai", "solla", "skip", "none", "nothing", "anything", "whatever", "maybe", "hmm",
    "show", "headphones", "earbuds", "watch", "speaker", "please", "sir", "madam",
}


def _is_valid_recipient(val: Optional[str]) -> bool:
    if not val:
        return False
    cleaned = val.strip()
    if not cleaned or "?" in cleaned or len(cleaned) > 40:
        return False
    words = re.findall(r"[a-zA-Z\u0B80-\u0BFF]+", cleaned.lower())
    if not words or len(words) > 3:
        return False
    if any(w in _RECIPIENT_STOPWORDS for w in words):
        return False
    return True


def _classify_message_fallback(q: str, prev_pending: Optional[str]) -> str:
    if re.search(r"\b(leave it|forget it|never mind|vidunga|paravala vidunga)\b", q) and category(q):
        return "new_request"
    if re.search(r"\b(just suggest|suggest something|recommend something|show me something|surprise me|edhavadhu kaatu|ethavadhu sollu)\b", q):
        return "recommendation_or_comparison"
    if re.search(r"\b(solla virupam illa|viruppam illa|don'?t want to say|dont want to share|not telling|prefer not|none of your business|skip)\b", q):
        return "refusal"
    if re.search(r"\b(i don'?t know|dont know|idk|theriyala|theriyadhu|no idea|not sure|maybe)\b", q):
        return "ambiguous_response"
    if "?" in q or re.search(r"\b(why|ethuku|eduku|epdi|how come|what do you mean|so many questions|evalo kelvi)\b", q):
        return "customer_question"
    if re.search(r"\b(haha|lol|ok thanks|thank you|cool|nice|you'?re funny)\b", q) and not category(q):
        return "casual_conversation"
    if re.search(r"\b(leave it|forget it|vidunga)\b", q):
        return "refusal"
    return "clarification_answer"


def _fallback_conversational_reply(mtype: str, prev_pending: Optional[str], lang: str, q: str) -> Optional[str]:
    lkey = "ta" if lang == "Tamil" else "tg" if lang == "Tanglish" else "en"
    if mtype == "customer_question":
        if re.search(r"(so many questions|evalo kelvi|asking.*questions)", q):
            return {
                "en": "Sorry about that! Let's skip the questions — I can show you our best-selling boAt options right away.",
                "ta": "மன்னிக்கவும்! இனி கேள்விகள் வேண்டாம் — நேரடியாக சிறந்த boAt தேர்வுகளைக் காட்டுகிறேன்.",
                "tg": "Sorry sir! Ini kelvi kekkala — direct-aa nalla boAt options kaaturen.",
            }[lkey]
        why_map = {
            "recipient": {
                "en": "Asking who it's for helps me match comfort, style, and features (like fitness tracking or simple calling). No pressure though — you can skip it and I'll suggest versatile picks!",
                "ta": "யாருக்காக என்று தெரிந்தால் அவர்களின் பயன்பாட்டிற்கு ஏற்ப சரியான தயாரிப்பை பரிந்துரைக்க முடியும். சொல்ல விருப்பமில்லை என்றால் தவிர்க்கலாம்!",
                "tg": "Yaaruku nu therinjaa avaroda usage-ku (music, fitness, calls) correct-ana option suggest panna mudiyum. Solla virupam illana paravala, skip pannalam!",
            },
            "budget": {
                "en": "Knowing your budget helps me pick the best value within your range without showing overpriced models. You can skip it if you'd like to see options across price ranges!",
                "ta": "உங்கள் பட்ஜெட் தெரிந்தால் அந்த விலைக்குள் சிறந்த மதிப்புள்ள பொருட்களைக் காட்ட முடியும். விருப்பமில்லை என்றால் தவிர்க்கலாம்!",
                "tg": "Unga budget therinjaa athukulla best value irukura models filter panna easy-aa irukum. Budget solla virupam illana paravala, skip pannalam!",
            },
            "dial_shape": {
                "en": "Square and round dials have a very different look and screen layout on the wrist — knowing your preference narrows down the best match, or you can pick 'Any dial'!",
                "ta": "Square மற்றும் Round dial வடிவங்கள் தோற்றத்தில் வேறுபடும் — உங்கள் விருப்பத்தைத் தெரிந்தால் சரியான வாட்சைக் காட்ட முடியும், அல்லது 'Any' சொல்லலாம்!",
                "tg": "Square and round dial look romba different-aa irukum — unga preference therinjaa best match kaatamudiyum, illana 'Any dial' sollunga!",
            },
        }
        return why_map.get(prev_pending or "", {
            "en": "Knowing your preference helps me narrow down the most suitable boAt product instead of overwhelming you with 1,000+ items. Feel free to skip or say 'just suggest something'!",
            "ta": "உங்கள் தேவையைத் தெரிந்தால் சரியான boAt தயாரிப்பைத் தேர்வு செய்ய உதவும். வேண்டுமென்றால் தவிர்க்கலாம்!",
            "tg": "Unga requirement therinjaa 1,000+ products la irundhu correct-ana option pick panna easy-aa irukum. Venumna skip pannalam!",
        })[lkey]
    if mtype == "refusal":
        return {
            "en": "Totally fine, no pressure at all! Let's go ahead without that.",
            "ta": "பரவாயில்லை, கட்டாயம் இல்லை! அதைத் தவிர்த்துவிட்டுத் தொடரலாம்.",
            "tg": "Paravala sir, no problem at all! Adha vittutu paakalam.",
        }[lkey]
    if mtype == "ambiguous_response":
        return {
            "en": "No worries at all! I'll pick versatile, well-rated boAt options for you.",
            "ta": "பரவாயில்லை! எல்லோருக்கும் பொருத்தமான சிறந்த boAt தேர்வுகளைக் காட்டுகிறேன்.",
            "tg": "Paravala! Ellarukkum suit aagura nalla boAt options kaaturen.",
        }[lkey]
    if mtype == "casual_conversation":
        return {
            "en": "Haha, glad to help! Tell me what boAt gear you're curious about, or say 'just suggest something'.",
            "ta": "மகிழ்ச்சி! எந்த boAt பொருள் பார்க்க வேண்டும் என்று சொல்லுங்கள்.",
            "tg": "Haha super! Enna boAt product paakanum nu sollunga, illana 'just suggest something' sollunga.",
        }[lkey]
    return None


def extract(q, ctx: ShoppingContext, lang: str):
    cfg = get_gemini_config()
    usage = {"model": cfg["model"], "gemini_called": False}
    if not cfg["configured"]:
        return {}, usage, "local"
    try:
        r = gemini_client.generate(
            prompt=(
                f"Customer language: {lang}\n"
                f"Pending question: {ctx.pending or 'none'}\n"
                f"Current context: category={ctx.category}, recipient={ctx.recipient}, occasion={ctx.occasion}, budget={ctx.max_price}\n"
                f"Customer text: {q}"
            ),
            system_instruction=(
                "You are an intelligent boAt sales assistant intent classifier. Understand English, Tamil, Tanglish, typos, slang, and sarcasm. "
                "Classify message_type into ONE of: clarification_answer, customer_question, ambiguous_response, refusal, correction, preference_change, casual_conversation, new_request, recommendation_or_comparison, out_of_scope. "
                "RULES:\n"
                "0. If the user asks about unrelated topics (coding, Python, math, politics, weather, recipes, general trivia) or unrelated competitor products (iPhone, Samsung, Sony TV, JBL without boAt), set message_type='out_of_scope' and leave all shopping fields null.\n"
                "1. If the user asks a question like 'why you need this?', 'athu ethuku unakku?', or 'why are you asking so many questions?', set message_type='customer_question', leave recipient/max_price NULL, write a warm natural conversational_reply in Customer language explaining why it helps (or apologizing if too many questions), and set next_step='recommend' if they are frustrated or 'answer_and_keep_pending' otherwise.\n"
                "2. If the user refuses ('budget solla virupam illa', 'skip'), set message_type='refusal', skip_or_any=true, and write a friendly non-pressuring conversational_reply.\n"
                "3. If the user says 'I don't know' / 'theriyala', set message_type='ambiguous_response', skip_or_any=true, and write a helpful conversational_reply.\n"
                "4. If the user says 'leave it, show headphones', set message_type='new_request', reset_context=true, category='Headphones', next_step='recommend'.\n"
                "5. If the user says 'just suggest something', set message_type='recommendation_or_comparison', next_step='recommend'.\n"
                "6. NEVER put arbitrary sentences, questions, or refusals into recipient, category, or features. Only extract explicit valid values. "
                "Categories: " + ", ".join(TYPES) + ". Features: " + ", ".join(FEATURES)
            ),
            response_schema=IntentDelta, temperature=0, max_output_tokens=600,
        )
        usage.update(gemini_called=True, prompt_tokens=r.prompt_tokens, completion_tokens=r.completion_tokens, total_tokens=r.total_tokens)
        if r.ok:
            return IntentDelta.model_validate_json(r.text).model_dump(exclude_none=True), usage, "gemini"
        return {}, usage, r.error_code or "unavailable"
    except (ValueError, ValidationError, RuntimeError, TypeError):
        return {}, usage, "invalid_extraction"


def update(ctx, text, delta, lang: str = "English"):
    q = text.lower().strip().replace(",", "")
    prev_pending = ctx.pending
    had_recipient = bool(ctx.recipient)
    mtype = delta.get("message_type") or _classify_message_fallback(q, prev_pending)
    conv_reply = delta.get("conversational_reply")
    next_step = delta.get("next_step")

    # Handle customer questions, refusals, ambiguity, and casual turns BEFORE mutating slots
    if mtype == "customer_question":
        if not conv_reply:
            conv_reply = _fallback_conversational_reply(mtype, prev_pending, lang, q)
        if next_step == "recommend" or re.search(r"(so many questions|evalo kelvi|asking.*questions)", q):
            if prev_pending and prev_pending not in ctx.asked_questions:
                ctx.asked_questions.append(prev_pending)
            ctx.pending = None
            if not ctx.category:
                ctx.category = "True Wireless Earbuds"
                ctx.product_type = ctx.category
            if ctx.max_price is None:
                ctx.no_limit = True
            return conv_reply
        # Preserve pending clarification while answering the customer's question!
        ctx.pending = prev_pending
        return conv_reply

    if mtype == "casual_conversation" and not category(q) and not delta.get("category"):
        if not conv_reply:
            conv_reply = _fallback_conversational_reply(mtype, prev_pending, lang, q)
        ctx.pending = prev_pending
        return conv_reply

    if mtype in ("refusal", "ambiguous_response"):
        if not conv_reply:
            conv_reply = _fallback_conversational_reply(mtype, prev_pending, lang, q)
        if prev_pending and prev_pending not in ctx.asked_questions:
            ctx.asked_questions.append(prev_pending)
        if prev_pending == "budget":
            ctx.no_limit = True
        elif prev_pending == "dial_shape":
            ctx.dial_shape = "any"
        elif prev_pending == "connectivity":
            ctx.connectivity = "any"
        elif prev_pending == "recipient":
            ctx.recipient = None
        ctx.pending = None
        if ctx.category and (ctx.max_price is not None or ctx.no_limit or mtype == "ambiguous_response"):
            return conv_reply
        if not ctx.category and mtype == "ambiguous_response":
            ctx.category = "True Wireless Earbuds"
            ctx.product_type = ctx.category
            ctx.no_limit = True
            return conv_reply

    if mtype == "new_request" or delta.get("reset_context") or (re.search(r"\b(leave it|forget it|vidunga)\b", q) and category(q)):
        ctx.occasion = None
        ctx.recipient = None
        ctx.pending = None
        ctx.asked_questions = []
        ctx.features, ctx.preferred_features, ctx.product_ids, ctx.use_case = [], [], [], None
        ctx.dial_shape, ctx.connectivity, ctx.battery_priority = None, None, None
        ctx.pending_upgrade, ctx.allow_above_budget, ctx.sort_cheapest = None, False, False

    if mtype == "recommendation_or_comparison" or next_step == "recommend":
        if re.search(r"\b(just suggest|suggest something|surprise me|edhavadhu kaatu|ethavadhu sollu)\b", q):
            if not ctx.category:
                ctx.category = {
                    "fitness": "Smart Watches",
                    "music": "Headphones",
                    "gaming": "Headphones",
                    "party": "Wireless Speakers",
                }.get(ctx.use_case, "True Wireless Earbuds")
                ctx.product_type = ctx.category
            if ctx.max_price is None:
                ctx.no_limit = True
            ctx.pending = None
            return conv_reply or _fallback_conversational_reply("ambiguous_response", prev_pending, lang, q)

    # Handle pending above-budget upgrade permission
    if ctx.pending_upgrade:
        if delta.get("accept_upgrade") is True or re.search(
            r"\b(yes|yeah|sure|ok|compare|show|upgrade|pannalama|pannunga|kaatu|சரி)\b", q
        ):
            ctx.allow_above_budget = True
            ctx.max_price = max(ctx.max_price or 0.0, float(ctx.pending_upgrade["price"]))
            ctx.exclusive = False
            ctx.pending_upgrade = None
        elif delta.get("accept_upgrade") is False or re.search(r"\b(no|nope|keep|venda|venam|வேண்டாம்)\b", q):
            ctx.pending_upgrade = None

    cat = category(q) or delta.get("category") or category(delta.get("product_type", "").lower())
    if not ctx.occasion and re.search(r"birthday|gift|பிறந்தநாள்|பரிசு", q):
        ctx.recipient = None
    if ctx.category and not category(q) and re.search(r"^(?:gaming|fitness|music|battery|calls)$", q):
        cat = ctx.category

    if cat in TYPES:
        if ctx.category and cat != ctx.category:
            # Category changed: retain recipient, occasion, budget; discard category-specific constraints
            ctx.features, ctx.preferred_features, ctx.product_ids, ctx.use_case = [], [], [], None
            ctx.dial_shape, ctx.connectivity, ctx.battery_priority = None, None, None
            ctx.asked_questions, ctx.pending_upgrade, ctx.allow_above_budget = [], None, False
            ctx.sort_cheapest = False
        ctx.category = cat
        ctx.product_type = cat

    budget = tools.parse_budget_constraints(q)
    # Only enable sort_cheapest when explicitly requested in this turn; reset on priority/feature changes
    if budget["sort_cheapest"] or delta.get("sort_cheapest") is True:
        ctx.sort_cheapest = True
    elif re.search(r"\b(best|quality|value|amoled|anc|features?)\b", q):
        ctx.sort_cheapest = False

    around = re.search(r"(?:around|near|approx|about)\s*₹?\s*(\d+(?:\.\d+)?)\s*(k)?", q)
    if around:
        budget["max_price"] = float(around[1]) * (1000 if around[2] else 1)
        budget["min_price"] = None
    number = re.search(r"(\d+(?:\.\d+)?)\s*(k)?\s*(?:ரூபாய்|க்கு|க்குள்|குள்|வரை|budget|rs\b)", q)
    if not number:
        number = re.fullmatch(r"(?:₹|rs\.?|inr|make it|increase to|change to|raise to|now)?\s*(\d+(?:\.\d+)?)\s*(k)?", q)
    ceiling = budget["max_price"]
    if ceiling is None and number:
        ceiling = float(number[1]) * (1000 if number[2] else 1)
    if ceiling is None:
        ceiling = delta.get("max_price")
    if re.search(r"no (?:budget|limit)|any budget|remove budget", q):
        ctx.min_price = ctx.max_price = None
        ctx.no_limit = True
    elif ceiling is not None and 0 <= ceiling <= 10000000:
        ctx.max_price = ceiling
        ctx.min_price = budget["min_price"] or delta.get("min_price")
        ctx.exclusive = bool(re.search(r"underr?|undr|below|less than|கீழ்|<(?![=])", q))
        ctx.no_limit = False

    if re.search(r"birthday|பிறந்தநாள்", q):
        ctx.occasion = "birthday"
    elif re.search(r"gift|பரிசு|anniversary", q) or delta.get("occasion"):
        ctx.occasion = (delta.get("occasion") or "gift")[:100]

    recipient = re.search(r"\b(sister|brother|dad|father|mother|mom|friend|partner|wife|husband|son|daughter|myself|amma|appa)\b|அம்மா|அப்பா", q)
    cand_rec = recipient[0] if recipient else delta.get("recipient")
    if cand_rec and _is_valid_recipient(cand_rec):
        ctx.recipient = cand_rec[:100]
    elif prev_pending == "recipient" and mtype == "clarification_answer" and not cat and ceiling is None and _is_valid_recipient(text):
        ctx.recipient = text.strip()[:100]

    use = next((name for name, pat in {
        "fitness": "fitness|gym|running|workout|உடற்பயிற்சி",
        "gaming": "gaming|games|கேமிங்",
        "music": "music|songs|இசை",
        "party": "party|parties",
        "calls": "calls|meetings",
        "battery": "better battery|longest battery",
    }.items() if re.search(pat, q)), delta.get("use_case"))
    if use:
        ctx.use_case = use[:100]

    if ctx.occasion and not ctx.category:
        ctx.category = {
            "fitness": "Smart Watches",
            "music": "Headphones",
            "gaming": "Headphones",
            "party": "Wireless Speakers",
            "calls": "True Wireless Earbuds",
        }.get(ctx.use_case)
        ctx.product_type = ctx.category

    # Dial shape & connectivity preferences
    if re.search(r"\bsquare\b", q) or delta.get("dial_shape") == "square":
        ctx.dial_shape = "square"
    elif re.search(r"\bround\b|\bcircular\b", q) or delta.get("dial_shape") == "round":
        ctx.dial_shape = "round"
    elif delta.get("dial_shape") == "any":
        ctx.dial_shape = "any"

    if re.search(r"\bwireless\b", q) or delta.get("connectivity") == "wireless":
        ctx.connectivity = "wireless"
    elif re.search(r"\bwired\b", q) or delta.get("connectivity") == "wired":
        ctx.connectivity = "wired"
    elif delta.get("connectivity") == "any":
        ctx.connectivity = "any"

    if re.search("any features|remove features|no feature", q):
        ctx.features = []
        ctx.preferred_features = []

    required = [k for k, pat in FEATURES.items() if re.search(pat, q)]
    if re.search(r"\b(?:wired|wireless)\b", q) and ctx.category == "Headphones":
        required.append("wireless" if "wireless" in q else "wired")
    if re.search(r"\b(?:with|needs?|must have)\s+(?:built.in )?(?:mic|microphone)\b", q):
        required.append("microphone")
    required += re.findall(r"\bip[x0-6][0-9]\b", q)
    for f in delta.get("features", []):
        key = f.lower().strip().replace(" ", "_")[:60]
        key = next((k for k, pat in FEATURES.items() if re.search(pat, key.replace("_", " "))), key)
        if key in ("waterproof", "water_resistant"):
            key = "water_resistance"
        if key in ("bluetooth", "wireless") and ctx.category in ("True Wireless Earbuds", "Wireless Speakers"):
            continue
        if key and key not in required and key not in ("gaming", "fitness", "music", "party"):
            required.append(key)
    ctx.features = list(dict.fromkeys(ctx.features + required))[:16]

    for pf in delta.get("preferred_features", []):
        pk = pf.lower().strip().replace(" ", "_")[:60]
        if pk and pk not in ctx.preferred_features:
            ctx.preferred_features.append(pk)

    # Mark answered question so we never repeat it
    if prev_pending and prev_pending not in ctx.asked_questions:
        ctx.asked_questions.append(prev_pending)
    if sales.is_any_or_skip(q) or delta.get("skip_or_any"):
        if prev_pending == "budget":
            ctx.no_limit = True
        if prev_pending == "dial_shape":
            ctx.dial_shape = "any"
        if prev_pending == "connectivity":
            ctx.connectivity = "any"

    ctx.pending = None
    # Preserve exact gift flow: if category is not chosen yet, ask recipient -> budget -> interests;
    # once category IS chosen, ask category preferences (e.g. dial_shape -> priority) before budget!
    if ctx.occasion and not ctx.recipient and "recipient" not in ctx.asked_questions:
        ctx.pending = "recipient"
    elif ctx.occasion and not had_recipient and ctx.recipient and prev_pending is None and not ctx.category and not ctx.use_case:
        ctx.pending = "interests"
    elif not ctx.category and ctx.occasion and ctx.max_price is None and not ctx.no_limit and "budget" not in ctx.asked_questions:
        ctx.pending = "budget"
    elif not ctx.category:
        ctx.pending = "interests" if (ctx.occasion and not ctx.use_case and "interests" not in ctx.asked_questions) else "category"
    else:
        is_vague_start = (
            prev_pending in (None, "interests", "category")
            and not sales.is_any_or_skip(q)
            and not delta.get("skip_or_any")
            and (
                bool(re.fullmatch(r"(?:show|suggest|recommend|find|i want|need|venum)?\s*(?:a\s+)?(?:boAt\s+)?[\w\s]{2,30}", q))
                or prev_pending in ("interests", "category")
            )
        )
        ctx.pending = sales.next_discovery_question(ctx, is_vague_start)
        if ctx.pending is None and ctx.occasion and ctx.max_price is None and not ctx.no_limit and "budget" not in ctx.asked_questions:
            ctx.pending = "budget"
    return conv_reply


def resolve(state):
    q = state["query"]
    ctx = ShoppingContext.model_validate(state.get("context") or {})
    lang = state.get("language") or ctx.preferred_language or "English"
    if lang == "English" and ctx.preferred_language in ("Tamil", "Tanglish") and not re.search(r"[a-z]{4,}", q.lower()):
        lang = ctx.preferred_language
    if lang in ("Tamil", "Tanglish"):
        ctx.preferred_language = lang
    if not state.get("context"):
        for t in state.get("history", []):
            if t["role"] == "user":
                update(ctx, t["content"], {}, lang)
            elif t.get("product_ids"):
                ctx.product_ids = t["product_ids"][:8]
    selected = list(dict.fromkeys(state.get("selected") or []))
    conv_reply = None
    if selected:
        delta, usage, mode = {}, {"model": get_gemini_config()["model"]}, "selection"
    else:
        delta, usage, mode = extract(q, ctx, lang)
        conv_reply = update(ctx, q, delta, lang)
    if delta.get("message_type") == "out_of_scope":
        return dict(
            context=ctx.model_dump(),
            language=lang,
            intent="out_of_scope",
            category=None,
            min_price=None,
            max_price=None,
            product_ids=[],
            features=[],
            sort_cheapest=False,
            token_usage=usage,
            diagnostics={"extraction": mode, "out_of_scope": True},
        )
    compare_flag = (
        bool(selected)
        or state["intent"] == "product_comparison"
        or delta.get("action") == "comparison"
        or "ஒப்பிடு" in q
        or bool(ctx.product_ids and re.search("better battery|best battery|better for", q, re.I))
    )
    model_mention = re.search(
        r"\b(?:rockerz|airdopes|stone|wave|lunar|storm|cosmos|ultima|xtend|enigma|nirvana|aavante|bassheads|immortal|energyshroom|partypal)\s+[\w-]+",
        q,
        re.I,
    )
    details = (
        delta.get("action") == "details"
        or bool(delta.get("product_name"))
        or bool(re.search(r"\b(details?|specs?|specifications?|pathi sollu|tell me about|about)\b", q, re.I))
        or (bool(model_mention) and not compare_flag and not re.search(r"\b(under|below|between|compare|vs)\b", q, re.I))
    )
    if (compare_flag or details) and (selected or ctx.product_ids or model_mention or delta.get("product_name")):
        ctx.pending = None
    intent = (
        "clarification"
        if ctx.pending
        else "product_comparison"
        if compare_flag
        else "product_specifications"
        if details
        else "recommendation"
    )
    return dict(
        context=ctx.model_dump(),
        language=lang,
        intent=intent,
        category=ctx.category,
        min_price=ctx.min_price,
        max_price=ctx.max_price,
        product_ids=ctx.product_ids,
        features=ctx.features,
        sort_cheapest=ctx.sort_cheapest or tools.parse_budget_constraints(q)["sort_cheapest"],
        token_usage=usage,
        diagnostics={"extraction": mode, "constraints": ctx.model_dump(exclude={"product_ids"}), "_conv_reply": conv_reply},
    )


def clean_specs(p):
    cleaned = {}
    cat = p.get("category")
    pname = str(p.get("name") or "")
    for k, v in (p.get("specifications") or {}).items():
        key = str(k).strip().lower().replace(" ", "_")
        val = sales.sanitize_spec_value(key, v, category=cat, product_name=pname)
        if val is not None:
            cleaned[key] = val
    return sales.enrich_specs_from_text(p, cleaned)


def has_feature(spec, key):
    val = spec.get(key, "").lower()
    if re.search(r"^(?:no\b|false|0\b|not |unsupported|without|none)", val):
        return False
    if key == "water_resistance":
        return bool(re.search(r"\bip[x0-6][1-9]\b|\b[1-9]\d*\s*atm\b|water.resistant|^yes$|^true$", val))
    if re.fullmatch("ip[x0-6][0-9]", key):
        return key in spec.get("water_resistance", "").lower()
    if not val:
        return False
    return True


def verify(product, ctx, include_unavailable=False):
    p = product
    name = str(p.get("name", "")).lower()
    head = name.split("|")[0]
    cat = p.get("category")
    if ctx.category and cat != ctx.category:
        return None, "category"
    if re.search(BLOCK, head) or cat not in TYPES or not re.search(TYPES[cat], name):
        return None, "product_type"
    if cat not in ("Accessories", "Chargers and Cables") and tools._ACCESSORY_NAME_RE.search(head):
        return None, "accessory"
    if cat == "Smart Watches" and re.search("earbud|airdope|headphone|speaker|earphone|ring|earpod", head):
        return None, "product_type"
    url = p.get("product_url") or p.get("source_url") or ""
    if not re.match(r"^https://(?:[a-z0-9-]+\.)*boat-lifestyle\.com/", url, re.I):
        return None, "source"
    spec = clean_specs(p)
    if ctx.category == "Headphones" and "wireless" in ctx.features and re.search(r"\bwireless\b", name):
        spec.setdefault("wireless", "Yes")
    if ctx.category == "Headphones" and "wired" in ctx.features and re.search(r"\bwired\b", name):
        spec.setdefault("wired", "Yes")
    if ctx.dial_shape in ("square", "round"):
        ds = spec.get("dial_shape", "").lower()
        if not ds:
            return None, "unknown_dial_shape"
        if ds != ctx.dial_shape:
            return None, "dial_shape"
    if ctx.connectivity in ("wired", "wireless"):
        if ctx.connectivity not in spec:
            return None, "unknown_connectivity"
        if not has_feature(spec, ctx.connectivity):
            return None, "connectivity"
    for k in ctx.features:
        if k not in spec and not (re.fullmatch(r"ip[x0-6][0-9]", k) and "water_resistance" in spec):
            return None, "unknown_feature"
        if not has_feature(spec, k):
            return None, "features"
    variants = p.get("variants") or [p]
    available = [v for v in variants if include_unavailable or (p.get("in_stock") is True and v.get("in_stock") is True)]
    if not available:
        return None, "stock"
    offers = []
    for v in available:
        price = v.get("price")
        if not isinstance(price, (int, float)) or not 0 < price < 1e8:
            continue
        if ctx.min_price is not None and price < ctx.min_price:
            continue
        if ctx.max_price is not None and (price > ctx.max_price or (ctx.exclusive and price == ctx.max_price)):
            continue
        offers.append(v)
    if not offers:
        return None, "price"
    v = min(offers, key=lambda x: (x.get("in_stock") is not True, x["price"], str(x.get("variant_id"))))
    original = v.get("original_price")
    return {
        **p,
        "price": v["price"],
        "original_price": original,
        "discount_percentage": round(100 * (1 - v["price"] / original)) if original and original > v["price"] else None,
        "in_stock": v.get("in_stock"),
        "variant_id": v.get("variant_id"),
        "variant_title": v.get("title"),
        "local_image_path": v.get("local_image_path") or p.get("local_image_path"),
        "image_url": v.get("image_url") or p.get("image_url"),
        "specifications": spec,
        "source_url": url,
        "name": p["name"].split("|")[0].strip(),
    }, None


def retrieve(db, query, ctx, *, limit=6, ids=None, cheapest=False, search_q=None):
    """Exhaust SQL pages before ranking. A vector result can only boost a verified ID."""
    ids = ids or []
    if ids:
        candidates = [tools.query_product_by_id(db, i) for i in ids]
    elif search_q and db is not None:
        page = tools.query_products(db, category=ctx.category, q=search_q, limit=60)
        candidates = page.get("products", [])
    else:
        candidates = []
        offset = 0
        while True:
            page = tools.query_products(db, category=ctx.category, offset=offset, limit=250)
            rows = page.get("products", [])
            candidates.extend(rows)
            offset += len(rows)
            if offset >= page["total"] or not rows:
                break

    rejects = Counter()
    eligible = {}
    include = bool(re.search(r"include (?:unavailable|out.of.stock)|show sold.out", query, re.I))
    for p in candidates:
        item, reason = verify(p, ctx, include) if p else (None, "missing")
        if reason:
            rejects[reason] += 1
        else:
            eligible[item["product_id"]] = item

    semantic = []
    semantic_scores: dict[str, float] = {}
    hybrid_error: str | None = None
    mode = "selected_ids" if ids else "complete_category_sql"
    if eligible and not ids and not tools.is_embedding_active():
        try:
            res = tools.hybrid_search(db, query=query, mode="hybrid", rerank=True, source_table="products", category=ctx.category, limit=24)
            for r in res.get("results", []):
                sid = r.get("source_id")
                if sid in eligible:
                    semantic.append(sid)
                    semantic_scores[sid] = float(r.get("rerank_score") or r.get("semantic_score") or 0.0)
            mode = "verified_hybrid"
        except Exception as exc:
            hybrid_error = str(exc)
            mode = "complete_category_sql_error"

    use_keys = {
        "fitness": ["heart_rate", "water_resistance", "fitness_tracking"],
        "gaming": ["gaming_latency", "microphone"],
        "calls": ["enc", "bluetooth_calling", "microphone"],
        "music": ["driver_size", "anc", "battery_life"],
        "battery": ["battery_life", "fast_charging"],
        "party": ["water_resistance", "wattage"],
    }
    tokens = set(re.findall(r"[a-z0-9]{3,}", query.lower()))

    def rank(p):
        spec = p["specifications"]
        relevant = [k for k in use_keys.get(ctx.use_case, []) if has_feature(spec, k)]
        pref_hits = [k for k in ctx.preferred_features if has_feature(spec, k)]
        quality_hits = [k for k in ("display", "anc", "enc", "bluetooth_calling", "battery_life", "water_resistance") if k in spec]
        keys = list(dict.fromkeys(ctx.features + relevant + pref_hits))
        if not keys:
            keys = [k for k in ("battery_life", "water_resistance", "driver_size", "gaming_latency", "bluetooth_version", "display") if k in spec]
        evidence = [k.replace("_", " ").title() + " · " + spec[k] for k in keys if k in spec]
        p["reason"] = " · ".join(evidence[:2]) or (
            "Lowest verified price first" if cheapest else "Best value within your budget" if ctx.max_price else "Verified stock and specs"
        )
        overlap = len(tokens.intersection(re.findall(r"[a-z0-9]{3,}", p["name"].lower())))
        rating_score = float(p.get("rating") or 0)
        if cheapest:
            return (p["price"], p["product_id"])
        dial_hit = 1 if (ctx.dial_shape in ("square", "round") and spec.get("dial_shape", "").lower() == ctx.dial_shape) else 0
        # Value-first ranking: feature match, dial match, quality indicators, rating, semantic relevance, then price
        return (
            -(len(relevant) + len(pref_hits) + dial_hit),
            -len(quality_hits),
            -round(rating_score, 1),
            -overlap,
            p["product_id"] not in semantic,
            p["price"],
            p["product_id"],
        )

    rows = list(eligible.values())
    if not ids:
        rows = sales.deduplicate_listings(rows)
        rows.sort(key=rank)
    else:
        for p in rows:
            rank(p)

    top_rows = rows[:limit] if limit else rows
    if not ids:
        sales.assign_fit_labels(top_rows, ctx)
    upgrade_offer = None if ids else sales.find_verified_upgrade(candidates, top_rows, ctx, verify)

    unknown_meta = sum(v for k, v in rejects.items() if k.startswith("unknown_"))
    return top_rows, dict(
        retrieved=len(candidates),
        rejected=dict(rejects),
        unknown_metadata=unknown_meta,
        verified=len(eligible),
        semantic_matches=len(set(semantic)),
        semantic_scores=dict(list(semantic_scores.items())[:6]),
        hybrid_error=hybrid_error,
        mode=mode,
        upgrade_offer=upgrade_offer,
    )


def money(price):
    return f"₹{price:,.2f}".removesuffix(".00")


def compare(cards, ctx):
    low = min(p.price for p in cards)
    high = max(p.price for p in cards)
    trade = {p.product_id: {"pros": [], "cons": []} for p in cards}
    rows = []

    def add(label, fn):
        rows.append({"label": label, "values": {p.product_id: fn(p) for p in cards}})

    add("Price", lambda p: money(p.price))
    add("Availability", lambda p: "In stock" if p.in_stock else "Out of stock" if p.in_stock is False else "Not specified")
    add("Variant", lambda p: p.variant_title or "Not specified")
    fields = {
        "Smart Watches": ["display", "dial_shape", "normal_usage", "calling_time", "standby_time", "heart_rate", "spo2", "gps", "bluetooth_calling", "fitness_tracking"],
        "Headphones": ["driver_size", "anc", "gaming_latency", "wireless", "wired", "playback_time"],
        "True Wireless Earbuds": ["anc", "enc", "gaming_latency", "driver_size", "playback_time"],
        "Wireless Speakers": ["output_power", "wattage", "driver_size", "playback_time"],
        "Power Banks": ["capacity", "wattage", "fast_charging"],
    }
    keys = ["battery_life", "water_resistance", "bluetooth_version"]
    for p in cards:
        keys += fields.get(p.category, []) + list(p.specifications)
    for k in dict.fromkeys(keys):
        add(k.replace("_", " ").title(), lambda p, _k=k: p.specifications.get(_k, "Not specified"))

    summary = [f"Price gap: {money(high - low)}."]
    winners = {}
    for p in cards:
        entry = trade[p.product_id]
        if p.price == low and high > low:
            entry["pros"].append("Lowest price")
        elif p.price > low:
            entry["cons"].append(f"{money(p.price - low)} above the lowest price")

    for key, label, pattern in [
        ("battery_life", "battery", r"(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)"),
        ("gaming_latency", "gaming", r"(\d+(?:\.\d+)?)\s*ms"),
    ]:
        vals = [re.fullmatch(pattern, str(p.specifications.get(key, "")).lower().strip()) for p in cards]
        if not all(vals):
            continue
        numbers = [float(v[1]) for v in vals]
        best = (min if label == "gaming" else max)(numbers)
        if numbers.count(best) != 1:
            continue
        winner = cards[numbers.index(best)]
        winners[label] = winner
        point = "Lowest latency" if label == "gaming" else "Longest stated battery life"
        summary.append(f"{point}: {winner.name} ({winner.specifications[key]}).")
        trade[winner.product_id]["pros"].append(point)
        for p in cards:
            if p != winner:
                trade[p.product_id]["cons"].append("Higher latency" if label == "gaming" else "Shorter stated battery life")

    priorities = {"fitness": ["heart_rate", "fitness_tracking", "water_resistance"], "calls": ["bluetooth_calling", "enc"], "music": ["anc"]}
    for focus, keys_list in priorities.items():
        for k in keys_list:
            if not all(k in p.specifications for p in cards):
                continue
            supported = [p for p in cards if has_feature(p.specifications, k)]
            if len(supported) == 1 and all(re.fullmatch(r"no|false|not supported", str(p.specifications[k]), re.I) for p in cards if p not in supported):
                label = k.replace("_", " ")
                summary.append(f"Only {supported[0].name} lists {label} support.")
                trade[supported[0].product_id]["pros"].append(label.title())
                winners[focus] = supported[0]
                break

    best = winners.get(ctx.use_case)
    lowest = [p for p in cards if p.price == low]
    for_whom = f"For {ctx.recipient}'s " if ctx.recipient else "For "
    if best and ctx.use_case in priorities:
        verdict = f"{for_whom}{ctx.use_case} needs, choose {best.name} for {trade[best.product_id]['pros'][-1]}. "
        verdict += f"Pay the {money(best.price - low)} difference only if you need that feature." if best.price > low else "It also has the lowest price."
    elif best:
        verdict = f"Choose {best.name} for {ctx.use_case}. Its {best.specifications['gaming_latency' if ctx.use_case == 'gaming' else 'battery_life']} is the strongest verified figure. "
        verdict += f"The {money(best.price - low)} premium buys that advantage." if best.price > low else "No extra spend is needed."
    elif "battery" in winners and len(lowest) == 1 and winners["battery"] != lowest[0]:
        bat_w = winners["battery"]
        verdict = (
            f"{for_whom}daily use, {lowest[0].name} is sufficient and saves {money(bat_w.price - lowest[0].price)}. "
            f"{bat_w.name} offers longer verified battery life ({bat_w.specifications['battery_life']}). Choose {bat_w.name} if frequent charging is inconvenient."
        )
    elif len(lowest) == 1:
        verdict = f"{lowest[0].name} is the budget pick. "
        verdict += "There is no verified advantage for your priorities that justifies paying more." if not winners else "Pay more only if the listed performance differences matter to you."
    else:
        verdict = "The lowest price is tied. Compare the highlighted specification differences above to pick the best fit."
    return dict(rows=rows, summary_by_need=summary, tradeoffs=trade, verdict=verdict)


def specialist(state, comparison=False):
    ctx = ShoppingContext.model_validate(state["context"])
    query = state["query"]
    ids = state.get("selected") or []
    q = query.lower()
    models = re.search(r"\b(?:rockerz|airdopes|stone|wave|lunar|nirvana|aavante|bassheads)\s+[\w-]+", q)
    if models and models[0].split()[-1] in {"under", "below", "with", "for", "within", "venum", "kulla", "between", "above", "around", "anc", "only"}:
        models = None
    named = comparison and not ids and (re.search(r"\bvs\b|versus", q) or models and " and " in q)
    if not ids and ctx.product_ids and not named and not models:
        if comparison:
            if "three" in q:
                n = 3
            elif "four" in q:
                n = 4
            elif re.search(r"\b(all|every|all of them|them|these)\b", q):
                n = min(4, len(ctx.product_ids))
            elif re.search(r"\b(first and third|1 and 3)\b", q) and len(ctx.product_ids) >= 3:
                ids = [ctx.product_ids[0], ctx.product_ids[2]]
                n = 0
            else:
                n = 2
            if n:
                ids = ctx.product_ids[:n]
        elif state["intent"] == "product_specifications" and re.search(r"first|second|third|fourth|this one", q):
            i = next((i for i, key in enumerate(["first", "second", "third", "fourth"]) if key in q), 0)
            ids = ctx.product_ids[i : i + 1]
        elif re.search(r"which one|of these|among them", q):
            ids = ctx.product_ids

    # Product-specific details lookup must NOT be blocked by previous budget/feature/category filters
    lookup_ctx = ctx
    search_q = None
    if state["intent"] == "product_specifications" and (models or not ids):
        lookup_ctx = ShoppingContext(category=None)
        if models:
            search_q = models[0]
        else:
            stop = {"tell", "me", "about", "pathi", "sollu", "details", "detail", "specs", "specification", "specifications", "features", "review", "price", "boat", "of", "the", "for", "and", "is", "this", "that"}
            q_toks = [t for t in re.findall(r"[a-z0-9]+", q) if t not in stop and len(t) >= 2]
            if q_toks:
                search_q = " ".join(q_toks[:3])

    products, diag = retrieve(
        state["_db"],
        query,
        lookup_ctx,
        ids=ids,
        limit=None if named or models or state["intent"] == "product_specifications" else 4 if comparison else 6,
        cheapest=state.get("sort_cheapest"),
        search_q=search_q,
    )
    if named:
        names = re.split(r"\bvs\b|versus| and ", q)
        chosen = []
        for part in names[:4]:
            matches = [p for p in products if p["name"].lower().removeprefix("boat ") in part]
            if not matches:
                model = re.search(r"\b(?:rockerz|airdopes|stone|wave|lunar|nirvana|aavante|bassheads)\s+[\w-]+", part)
                if model:
                    matches = [p for p in products if re.search(r"\b" + re.escape(model[0]) + r"\b", p["name"].lower())]
                    if len(matches) != 1:
                        matches = []
            if matches:
                chosen.append(max(matches, key=lambda p: len(p["name"])))
        products = chosen if len(chosen) == len(names) == len({p["product_id"] for p in chosen}) else []
    elif models and not ids:
        matches = [p for p in products if p["name"].lower().removeprefix("boat ") in q]
        if matches:
            products = [max(matches, key=lambda p: len(p["name"]))]
        else:
            m_str = models[0]
            fuzzy = [p for p in products if m_str in p["name"].lower()]
            products = fuzzy[:1] if state["intent"] == "product_specifications" and len(fuzzy) >= 1 else fuzzy[:6]
    elif state["intent"] == "product_specifications" and not ids:
        # Generic model name lookup (e.g. "Smartwatch Gold pathi sollu", "tell me about Smartwatch Delta")
        matches = [p for p in products if p["name"].lower().removeprefix("boat ") in q]
        if matches:
            products = [max(matches, key=lambda p: len(p["name"]))]
        else:
            stop = {"tell", "me", "about", "pathi", "sollu", "details", "detail", "specs", "specification", "specifications", "features", "review", "price", "boat", "of", "the", "for", "and", "is", "this", "that"}
            q_toks = [t for t in re.findall(r"[a-z0-9]+", q) if t not in stop and len(t) >= 2]
            scored = []
            for p in products:
                p_toks = set(re.findall(r"[a-z0-9]+", p["name"].lower()))
                hits = sum(1 for t in q_toks if t in p_toks)
                if hits:
                    scored.append((hits, p))
            scored.sort(key=lambda x: (-x[0], len(x[1]["name"])))
            products = [scored[0][1]] if scored else products[:1]

    if comparison and (not 2 <= len(products) <= 4 or ids and len(products) != len(ids)):
        products = []
    elif comparison and not ids and not named:
        products = products[:2]
    return {"raw_products": products, "retrieval_status": diag["mode"], "diagnostics": {**state["diagnostics"], **diag}}


def response(state):
    ctx = ShoppingContext.model_validate(state["context"])
    cards = state.get("verified_products", [])
    ids = [p.product_id for p in cards]
    if ids:
        ctx.product_ids = ids
    elif state["intent"] == "recommendation":
        ctx.product_ids = []

    comp = None
    pref_chips: list[dict[str, str]] = []
    chips = ["Increase budget", "Remove features"]
    tok_update: Optional[dict[str, Any]] = None

    conv_reply = state.get("diagnostics", {}).get("_conv_reply")
    if state["intent"] == "clarification":
        kind = "clarification"
        answer, chips, pref_chips = sales.build_clarification_payload(ctx, state["language"])
        if conv_reply:
            answer = conv_reply
            if "Just suggest something" not in chips:
                chips = [*chips[:3], "Just suggest something"]
                pref_chips = [*pref_chips[:3], {"label": "Just suggest something", "value": "Just suggest something", "icon": "sparkles"}]
    elif not cards:
        kind = "zero_results"
        scope = ctx.category or "products"
        if ctx.dial_shape in ("square", "round"):
            scope += f" with {ctx.dial_shape} dial"
        if ctx.connectivity in ("wired", "wireless"):
            scope += f" ({ctx.connectivity})"
        if ctx.max_price is not None:
            scope += (" below " if ctx.exclusive else " up to ") + money(ctx.max_price)
        if ctx.features:
            scope += " with " + ", ".join(x.replace("_", " ") for x in ctx.features)
        unk = state.get("diagnostics", {}).get("unknown_metadata", 0)
        unk_note = f" ({unk} other in-stock models did not specify that attribute in catalog metadata.)" if unk else ""
        answer = f"I couldn't verify an available confirmed match for {scope} right now.{unk_note}"
        if state["intent"] == "product_comparison":
            answer = "I couldn't verify every item for this comparison. Please select two to four matching products."
        elif state["language"] == "Tamil":
            answer = f"இந்த நிபந்தனைகளுக்கு ({scope}) உறுதிசெய்யப்பட்ட பொருள் இப்போது கிடைக்கவில்லை."
        elif state["language"] == "Tanglish":
            answer = f"Indha conditions-ku ({scope}) confirmed match ippo verify panna mudiyala.{unk_note}"
        chips = (["Any dial"] if ctx.dial_shape in ("square", "round") else []) + (
            ["Under ₹2,000", "Under ₹3,000", "No limit"] if ctx.max_price else ["Remove features", "Headphones", "Earbuds"]
        )
    elif state["intent"] == "product_comparison":
        kind = "comparison"
        comp = compare(cards, ctx)
        answer, tok_update = sales.generate_sales_answer(
            state["query"], state["language"], ctx, cards, kind, comp_verdict=comp["verdict"]
        )
        chips = ["First one details", "Second one details", "Cheapest"]
    else:
        kind = "details" if state["intent"] == "product_specifications" and len(cards) == 1 else "recommendation"
        upgrade_offer = state.get("diagnostics", {}).get("upgrade_offer")
        if upgrade_offer and kind == "recommendation":
            ctx.pending_upgrade = upgrade_offer
        else:
            ctx.pending_upgrade = None
        answer, tok_update = sales.generate_sales_answer(
            state["query"], state["language"], ctx, cards, kind, upgrade_offer=upgrade_offer if kind == "recommendation" else None
        )
        if conv_reply and conv_reply.split()[0].lower() not in answer.lower():
            answer = f"{conv_reply}\n\n{answer}"
        chips = sales.smart_follow_ups(
            ctx,
            kind,
            cards,
            state["language"],
            upgrade_offer=upgrade_offer if kind == "recommendation" else None,
        )

    if kind == "zero_results" and state.get("diagnostics", {}).get("mode") == "selected_ids" and state["intent"] != "product_comparison":
        answer = "I couldn’t verify the requested details for that selection."

    req_summary = sales.build_requirement_summary(ctx)
    out = dict(
        answer=answer,
        response_type=kind,
        comparison_data=comp,
        context=ctx.model_dump(),
        follow_up_suggestions=chips,
        preference_chips=pref_chips,
        requirement_summary=req_summary,
        diagnostics={**state["diagnostics"], "final_product_ids": ids, "verification": "passed" if ids else "no cards"},
    )
    if tok_update and tok_update.get("gemini_called"):
        prev_tok = state.get("token_usage") or {}
        out["token_usage"] = {
            "model": tok_update["model"],
            "prompt_tokens": int(prev_tok.get("prompt_tokens", 0)) + int(tok_update.get("prompt_tokens", 0)),
            "completion_tokens": int(prev_tok.get("completion_tokens", 0)) + int(tok_update.get("completion_tokens", 0)),
            "total_tokens": int(prev_tok.get("total_tokens", 0)) + int(tok_update.get("total_tokens", 0)),
            "gemini_called": True,
        }
    return out

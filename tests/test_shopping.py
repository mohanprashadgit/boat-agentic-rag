"""End-to-end graph tests with a small adversarial catalog, no model or network."""
import os
from unittest.mock import patch

import pytest
from backend.ai import graph,tools,shopping
from backend.ai.schemas import ChatRequest,ShoppingContext
from backend.ai.config import GeminiCallResult


def product(id, name, category, price=899, stock=True, **specs):
    return dict(product_id=id,name=name,category=category,price=price,in_stock=stock,
                source_url="https://www.boat-lifestyle.com/products/"+id,specifications=specs)


W="Smart Watches"
H="Headphones"
E="True Wireless Earbuds"
S="Wireless Speakers"
CATALOG=[
    product("plan","Smartwatch Subscription",W,199),
    product("fake","Airdopes earbuds for watch",W),
    product("band","Watch strap",W),
    product("bad","boAt Wave Test",W,799,False,water_resistance="IP68"),
    product("neg","Smart watch Alpha",W,990,water_resistance="No",gps="Not supported"),
    product("wet","Smartwatch Delta",W,900,water_resistance="IP68",gps="Yes",heart_rate="Yes"),
    product("more","Smartwatch Gold",W,1800,water_resistance="IP67",amoled="Yes"),
    product("bud","Airdopes 141 Earbuds",E,780,anc="Yes",water_resistance="IPX5"),
    product("h1","Rockerz 450 Headphones",H,999,battery_life="30h",gaming_latency="60ms"),
    product("h2","Rockerz 550 Headphones",H,1499,battery_life="50 hours",gaming_latency="40ms",anc="yes"),
    product("h3","Rockerz 650 Headphones",H,1999,battery_life="40h"),
    product("h4","Rockerz 750 Headphones",H,2200),
    product("s","Stone 100 Speaker",S,750,water_resistance="IPX6"),
    product("n","Rockerz 255 Neckband","Neckbands"),
    product("p","Energyshroom Power Bank","Power Banks"),
    product("bar","Aavante Soundbar","Soundbars"),
    product("t","Slazer Trimmer","Trimmers"),
    product("cam","Dash Cam A","Dashcams"),
    product("proj","Projector A","Projectors")
]


@pytest.fixture(autouse=True)
def catalog(monkeypatch):
    monkeypatch.setenv('DISABLE_LOCAL_EMBEDDING','true')
    monkeypatch.setenv('GEMINI_API_KEY','')
    def page(db,category,offset,limit):
        rows=[p for p in CATALOG if category is None or p["category"]==category]
        return {"products":rows[offset:offset+2],"total":len(rows)}
    monkeypatch.setattr(tools,"query_products",page)
    monkeypatch.setattr(tools,"query_product_by_id",lambda db,id:next((p for p in CATALOG if p["product_id"]==id),None))
    monkeypatch.setattr(tools,"hybrid_search",lambda *a,**k:pytest.fail("unexpected embedding request"))


def ask(q,prev=None,ids=None,history=None):
    r=graph.run_agent_workflow(None,ChatRequest(message=q,context=prev.context if prev else None,
            selected_product_ids=ids or [],history=history or []))
    cards=[p.product_id for p in r.products]
    assert len(set(cards))==len(cards)
    assert cards==[s.product_id for s in r.sources]==r.diagnostics.get("final_product_ids",[])
    for p in r.products:
        assert p.in_stock and p.category==r.context.category
        assert p.product_id not in ("bad","band","fake","plan")
        assert r.context.max_price is None or p.price<=r.context.max_price
        if not r.comparison:
            assert p.name in r.answer
    return r


@pytest.mark.parametrize("q,cat,expected",[
 ("watch under 1000",W,{"wet","neg"}),("watch underr 1000",W,{"wet","neg"}),
 ("wtch undr 1000",W,{"wet","neg"}),("smart wacth below 1k",W,{"wet","neg"}),
 ("1000 kulla nalla watch venum",W,{"wet","neg"}),("₹1000 கீழ் ஸ்மார்ட் வாட்ச்",W,{"wet","neg"}),
 ("கடிகாரம் 1000க்குள்",W,{"wet","neg"}),("smartwatch with GPS",W,{"wet"}),
 ("watch under 900",W,set()),("watch up to 900",W,{"wet"}),
 ("water resistance watch venum 1k kulla",W,{"wet"}),("waterproof watch below 950",W,{"wet"}),
 ("watch with amoled",W,{"more"}),("IP68 watch",W,{"wet"}),("watch with spo2",W,set()),
 ("heart rate watch",W,{"wet"}),("earbuds under 1000",E,{"bud"}),("earbds 1k kulla",E,{"bud"}),
 ("ANC airdopes below 2k",E,{"bud"}),("இயர்பட்ஸ் ₹1500 கீழ்",E,{"bud"}),
 ("best headphones under 1500",H,{"h1","h2"}),("headset below 1k",H,{"h1"}),
 ("hedphones under 2k",H,{"h1","h2","h3"}),("ஹெட்போன் 1000க்குள்",H,{"h1"}),
 ("headphones with ANC",H,{"h2"}),("low latency gaming headphones",H,{"h1","h2"}),
 ("headphones between 1200 and 2000",H,{"h2","h3"}),("headphones under ₹500",H,set()),
 ("speaker for gym",S,{"s"}),("தண்ணீர் ஸ்பீக்கர்",S,{"s"}),("speaker with ANC",S,set()),
 ("neckband under 1000","Neckbands",{"n"}),("power bank 2k kulla","Power Banks",{"p"}),
 ("soundbar under 3000","Soundbars",{"bar"}),("trimmer below 2000","Trimmers",{"t"}),
 ("dashcam under 2000","Dashcams",{"cam"}),("projector below 10k","Projectors",{"proj"}),
])
def test_query(q,cat,expected):
    r=ask(q)
    assert r.context.category==cat
    assert {p.product_id for p in r.products}==expected
    assert r.response_type==("recommendation" if expected else "zero_results")


def test_gift_and_reset():
    a=ask("I need a birthday gift")
    assert a.context.pending=="recipient"
    b=ask("My sister",a)
    assert b.context.pending=="budget"
    c=ask("Under 3000",b)
    assert c.context.pending=="interests"
    d=ask("Music",c)
    assert d.context.recipient=="sister" and d.context.category==H and len(d.products)==4
    assert not ask("Earbuds").context.recipient


def test_followup():
    r=ask("water resistance watch venum",ask("watch under 1000"))
    assert r.context.max_price==1000 and r.context.product_ids==["wet"]
    r=ask("increase to 2000",r)
    assert set(r.context.product_ids)=={"wet","more"}
    assert ask("earbuds instead",r).context.features==[]
    assert ask("water resistance watch venum",history=[dict(role="user",content="watch under 1000")]).context.product_ids==['wet']


@pytest.mark.parametrize("n",[2,3,4])
def test_selected(n):
    ids=["h2","h1","h3","h4"][:n]
    r=ask("Compare selected",ask("Gaming headphones under 3000"),ids)
    assert r.response_type=="comparison" and r.comparison.products==r.products
    assert r.context.product_ids==ids
    assert all(list(row.values)==ids for row in r.comparison.rows)
    if n==2:
        assert "550" in r.comparison.verdict and "500" in r.comparison.verdict
    else:
        assert "Not specified" in str(r.comparison.rows)
    assert not ask("Compare selected",r,["h1","bud"]).products


def test_variant():
    p=dict(CATALOG[5],price=1800,variants=[dict(price=250,in_stock=False),dict(price=950,in_stock=True,title="Red")])
    ctx=ShoppingContext(category=W,max_price=1000)
    assert shopping.verify(p,ctx)[0]["price"]==950
    p["price"]=300
    ctx.max_price=800
    assert shopping.verify(p,ctx)[1]=="price"


def test_hybrid_only_reorders_valid(monkeypatch):
    monkeypatch.setattr(tools,'is_embedding_active',lambda:False)
    monkeypatch.setattr(tools,'hybrid_search',lambda *a,**kw:dict(results=[dict(source_id=i) for i in ["plan","bud","fake","bad","more","wet"]]))
    r=ask("water resistant watch under 1000")
    assert r.context.product_ids==["wet"] and r.diagnostics["retrieved"]==7
    assert r.diagnostics["semantic_matches"]==1


def test_structured_request(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY","stub")
    with patch.object(shopping.gemini_client,"generate",return_value=GeminiCallResult(True,'{"action":"recommendation","category":"Smart Watches","features":["gps"],"max_price":3000}',"test",total_tokens=12)) as call:
        r=ask("wtch under 1000")
        assert call.call_count>=1 and call.call_args_list[0].kwargs['response_schema'] is shopping.IntentDelta
        assert r.token_usage.total_tokens>=12 and r.context.max_price==1000 and r.context.product_ids==["wet"]


def test_named_comparison():
    r=ask("Compare Rockerz 450 vs Rockerz 550")
    assert r.context.product_ids==["h1","h2"] and r.comparison
    assert not ask("Compare Rockerz 450 and Rockerz 98765").products


def test_details_and_unknown_specs():
    r=ask("First one details",ask("Headphones below 1000"))
    assert r.response_type=="details" and r.context.product_ids==["h1"]
    assert not ask("Headphones with microphone").products
    assert not ask("watch around 800").products


def test_tanglish_gift_discovery_and_dial_shape(monkeypatch):
    cat = list(CATALOG) + [
        product("sw_sq", "boAt Wave Call 2 | Square Dial Bluetooth Calling", W, 2499, rating=4.5, dial_shape="Square", bluetooth_calling="Yes", battery_life="7 days"),
        product("sw_rd", "boAt Lunar Connect | Round Dial AMOLED", W, 2799, rating=4.4, dial_shape="Round", amoled="Yes"),
        product("sw_up", "boAt Ultima Prism | Square Dial AMOLED Display", W, 3299, rating=4.7, dial_shape="Square", amoled="Yes", bluetooth_calling="Yes"),
    ]
    def page(db, category, offset, limit):
        rows = [p for p in cat if category is None or p["category"] == category]
        return {"products": rows[offset:offset + 5], "total": len(rows)}
    monkeypatch.setattr(tools, "query_products", page)
    monkeypatch.setattr(tools, "query_product_by_id", lambda db, i: next((p for p in cat if p["product_id"] == i), None))

    a = ask("Amma ku gift venum")
    assert a.response_type == "clarification" and a.context.pending == "interests"
    b = ask("Watch", a)
    assert b.response_type == "clarification" and b.context.pending == "dial_shape"
    c = ask("Square", b)
    assert c.response_type == "clarification" and c.context.pending == "watch_priority"
    d = ask("All features, budget 3000", c)
    assert d.response_type == "recommendation"
    assert all(p.price <= 3000 for p in d.products)
    assert any(p.product_id == "sw_sq" for p in d.products)
    assert d.context.pending_upgrade and d.context.pending_upgrade["product_id"] == "sw_up"
    e = ask("Yes, show upgrade", d)
    assert any(p.product_id == "sw_up" for p in e.products)


def test_malformed_specs_deal_stock_and_category_reset(monkeypatch):
    cat = list(CATALOG) + [
        product("bh900", "boAt BassHeads 900 Wired Headphones", H, 799, battery_life="000 h", wired="Yes"),
        product("bh910", "boAt BassHeads 910 Wired Headphones", H, 899, battery_life="000 h", wired="Yes"),
        product("ap_reg", "boAt Airdopes 181 Pro", E, 1899, battery_life="100 hours"),
        product("ap_deal", "boAt Airdopes 181 Pro Deal Stock", E, 1899, battery_life="100 hours"),
    ]
    def page(db, category, offset, limit):
        rows = [p for p in cat if category is None or p["category"] == category]
        return {"products": rows[offset:offset + 5], "total": len(rows)}
    monkeypatch.setattr(tools, "query_products", page)
    monkeypatch.setattr(tools, "query_product_by_id", lambda db, i: next((p for p in cat if p["product_id"] == i), None))

    cmp_res = ask("Compare selected", ask("Wired headphones under 1000"), ["bh900", "bh910"])
    assert cmp_res.response_type == "comparison"
    assert "000 h" not in str(cmp_res.comparison.rows)
    assert "Not specified" in str(cmp_res.comparison.rows)

    ear = ask("Earbuds under 2000")
    ids = [p.product_id for p in ear.products]
    assert not ("ap_reg" in ids and "ap_deal" in ids)

    # Category switch keeps budget but drops dial_shape and sort_cheapest
    ch = ask("Cheapest square smartwatch under 3000")
    assert ch.context.sort_cheapest is True and ch.context.dial_shape == "square"
    sw = ask("Earbuds instead", ch)
    assert sw.context.max_price == 3000 and sw.context.dial_shape is None and sw.context.sort_cheapest is False


def test_strict_required_vs_unknown_metadata_and_battery_distinction(monkeypatch):
    cat = [
        product("sw_unknown", "boAt Storm Basic", W, 1999, battery_life="7 days"),
        product("sw_sq_ok", "boAt Xtend Square | 7 days normal usage, 2 days BT calling, 15 days standby", W, 2499, dial_shape="Square", bluetooth_calling="Yes"),
        product("sw_rd_ok", "boAt Lunar Round | 5 days normal usage, 30 days standby", W, 2299, dial_shape="Round"),
        product("sb_bad", "boAt Aavante 1200", "Soundbars", 4999, battery_life="1200 h"),
    ]
    def page(db, category, offset, limit):
        rows = [p for p in cat if category is None or p["category"] == category]
        return {"products": rows[offset:offset + 5], "total": len(rows)}
    monkeypatch.setattr(tools, "query_products", page)
    monkeypatch.setattr(tools, "query_product_by_id", lambda db, i: next((p for p in cat if p["product_id"] == i), None))

    # Required dial_shape must NOT silently include sw_unknown
    sq = ask("Square smartwatch under 3000")
    assert [p.product_id for p in sq.products] == ["sw_sq_ok"]
    assert sq.diagnostics["unknown_metadata"] == 1

    # Category-aware battery sanitization: Soundbar '1200 h' from model number is rejected
    sb = ask("Soundbar under 6000")
    assert sb.products[0].specifications.get("battery_life") is None

    # Battery type distinction in comparison
    cmp_sw = ask("Compare selected", ask("Smartwatch under 3000"), ["sw_sq_ok", "sw_rd_ok"])
    labels = {r.label: r.values for r in cmp_sw.comparison.rows}
    assert labels["Normal Usage"]["sw_sq_ok"] == "7 days"
    assert labels["Calling Time"]["sw_sq_ok"] == "2 days bt calling" or "2 days" in labels["Calling Time"]["sw_sq_ok"]
    assert labels["Standby Time"]["sw_rd_ok"] == "30 days"


def test_conversational_understanding_and_no_forced_slots():
    # 1. "why you need this?" & "athu ethuku unakku?" must NOT become recipient, and must preserve pending
    g1 = ask("I need a birthday gift")
    assert g1.context.pending == "recipient"

    q_en = ask("why you need this?", g1)
    assert q_en.response_type == "clarification"
    assert q_en.context.recipient is None
    assert q_en.context.pending == "recipient"
    assert "why" not in (q_en.context.recipient or "").lower()

    q_tg = ask("athu ethuku unakku?", g1)
    assert q_tg.response_type == "clarification"
    assert q_tg.context.recipient is None
    assert q_tg.context.pending == "recipient"

    # 2. "I don't know" & "just suggest something" skip gracefully and recommend
    idk = ask("I don't know", g1)
    assert idk.context.recipient is None
    assert idk.response_type == "recommendation" and len(idk.products) > 0

    sug = ask("just suggest something", g1)
    assert sug.context.recipient is None
    assert sug.response_type == "recommendation" and len(sug.products) > 0

    # 3. "budget solla virupam illa" respects refusal without forcing budget
    g2 = ask("My sister", g1)
    assert g2.context.pending == "budget"
    ref = ask("budget solla virupam illa", g2)
    assert ref.context.no_limit is True
    assert ref.context.max_price is None

    # 4. "leave it, show headphones" resets gift context and shows headphones
    lv = ask("leave it, show headphones", g1)
    assert lv.context.recipient is None and lv.context.occasion is None
    assert lv.context.category == H and lv.response_type == "recommendation"

    # 5. "why are you asking so many questions?" stops asking and recommends
    frust = ask("why are you asking so many questions?", g1)
    assert frust.context.pending is None
    assert frust.response_type == "recommendation" and len(frust.products) > 0


def test_strict_boat_only_scope_and_identity():
    for q in ("Write python code for binary search", "Who is the prime minister?", "Recommend an iPhone"):
        r = graph.run_agent_workflow(None, ChatRequest(message=q))
        assert r.response_type == "blocked"
        assert r.products == []
        assert "boAt" in r.answer

    ident = graph.run_agent_workflow(None, ChatRequest(message="Who are you?"))
    assert ident.response_type == "greeting" and "boAt" in ident.answer


def test_chat_persistence_summary_analytics_and_delete():
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from backend.db.models import ChatMessageModel, ChatSessionModel
    from backend.ai import chat_store

    eng = create_engine("sqlite:///:memory:")
    ChatSessionModel.__table__.create(eng)
    ChatMessageModel.__table__.create(eng)
    Local = sessionmaker(bind=eng)
    db = Local()

    req = ChatRequest(message="Headphones under 1500", session_id="s-1", customer_id="cust-A")
    res = graph.run_agent_workflow(None, req)
    chat_store.record_chat_turn(db, req, res, customer_id="cust-A")

    assert len(chat_store.list_customer_chats(db, "cust-A")) == 1
    assert chat_store.list_customer_chats(db, "cust-B") == []
    assert chat_store.get_customer_chat(db, "s-1", "cust-B") is None

    chat_store.record_chat_feedback(db, "s-1", "cust-A", "up")
    s1 = chat_store.summarize_conversation(db, "s-1")
    assert s1 and s1["cached"] is False
    s2 = chat_store.summarize_conversation(db, "s-1")
    assert s2 and s2["cached"] is True

    analytics = chat_store.get_customer_demand_analytics(db)
    assert analytics["total_conversations"] == 1
    assert analytics["feedback"]["up"] == 1

    assert chat_store.delete_conversation(db, "s-1") is True
    assert chat_store.get_admin_conversation(db, "s-1") is None
    db.close()


def test_memory_compare_all_and_use_case_retention(monkeypatch):
    # Ensure 3+ headphones are returned and "compare all three" compares all 3
    r1 = ask("headphones under 2500")
    assert len(r1.products) >= 3
    r2 = ask("compare all three", r1)
    assert r2.response_type == "comparison"
    assert r2.comparison is not None
    assert len(r2.comparison.products) == 3

    # Water-resistant watch -> gym and office wear retains watch + water_resistance without restarting gift discovery
    w1 = ask("Water-resistant watch")
    assert w1.context.category == W
    assert "water_resistance" in w1.context.features
    w2 = ask("gym and office wear", w1)
    assert w2.context.category == W
    assert "water_resistance" in w2.context.features
    assert w2.context.occasion is None
    assert w2.context.recipient is None


def test_product_details_routing_ignores_prior_budget_and_category():
    r1 = ask("Smart Watches under 1000")
    assert r1.context.category == W
    assert r1.context.max_price == 1000

    # Asking about a higher-priced watch or different-category model should route to PRODUCT_DETAILS
    r2 = graph.run_agent_workflow(
        None,
        ChatRequest(message="tell me about Rockerz 450", context=r1.context),
    )
    assert r2.response_type == "details"
    assert len(r2.products) == 1
    assert r2.products[0].product_id == "h1"
    # Previous budget constraint is preserved for future recommendation turns
    assert r2.context.max_price == 1000

    # Fuzzy / Tanglish "pathi sollu" also routes to PRODUCT_DETAILS
    r3 = graph.run_agent_workflow(
        None,
        ChatRequest(message="Smartwatch Gold pathi sollu", context=r1.context),
    )
    assert r3.response_type == "details"
    assert len(r3.products) == 1
    assert r3.products[0].product_id == "more"


def test_smart_follow_ups_context_aware():
    r_rec = ask("Smart Watches under 2000")
    assert 3 <= len(r_rec.follow_up_suggestions) <= 5

    r_det = graph.run_agent_workflow(
        None,
        ChatRequest(message="tell me about Smartwatch Delta", context=r_rec.context),
    )
    assert r_det.response_type == "details"
    assert 3 <= len(r_det.follow_up_suggestions) <= 5
    assert any("warranty" in s.lower() or "compare" in s.lower() or "similar" in s.lower() for s in r_det.follow_up_suggestions)


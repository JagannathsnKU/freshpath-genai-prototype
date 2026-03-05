
import pandas as pd
import numpy as np
import html
import streamlit as st
from datetime import date

# ============================================================
# FreshPath "AI Store Manager Copilot" — Prototype Streamlit App
# - Uses your CSV formats (sample files are first 1,000 rows only).
# - Designed to scale: minimal columns, cached aggregates, optional DuckDB.
# - No external LLM required (demo-friendly). The "copilot" output is templated + explainable.
# ============================================================

st.set_page_config(
    page_title="FreshPath AI Copilot — Maximize Profit",
    page_icon="🥬",
    layout="wide",
    initial_sidebar_state="expanded",
)

# -------------------------
# CUSTOM THEME — AI dashboard look (Streamlit; Framer-style polish via CSS)
# -------------------------
st.markdown("""
<style>
    /* Import a clean, modern font */
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&display=swap');
    
    html, body, [data-testid="stAppViewContainer"], .stApp { 
        font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif !important;
        background: linear-gradient(160deg, #0f172a 0%, #1e293b 50%, #0f172a 100%) !important;
    }
    
    /* Hide default Streamlit padding/max-width for full-bleed feel */
    .block-container { padding-top: 1.5rem !important; padding-bottom: 2rem !important; max-width: 1400px !important; }
    
    /* Header / hero */
    .fp-hero {
        background: linear-gradient(135deg, rgba(34, 197, 94, 0.12) 0%, rgba(16, 185, 129, 0.08) 50%, transparent 100%);
        border: 1px solid rgba(34, 197, 94, 0.25);
        border-radius: 16px;
        padding: 1.5rem 1.75rem;
        margin-bottom: 1.5rem;
    }
    .fp-hero-title {
        font-size: 0.85rem;
        font-weight: 600;
        color: #22c55e;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        margin-bottom: 0.35rem;
    }
    .fp-hero-sub {
        font-size: 1rem;
        color: #94a3b8;
        margin-bottom: 0;
    }
    
    /* AI badge */
    .fp-ai-badge {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        background: linear-gradient(135deg, #22c55e 0%, #10b981 100%);
        color: white;
        font-size: 0.75rem;
        font-weight: 600;
        padding: 0.35rem 0.75rem;
        border-radius: 999px;
        margin-bottom: 0.5rem;
    }
    
    /* Suggestion card — main AI output */
    .fp-suggestion-card {
        background: rgba(30, 41, 59, 0.8);
        border: 1px solid rgba(71, 85, 105, 0.5);
        border-radius: 12px;
        padding: 1.25rem 1.5rem;
        margin: 1rem 0;
        line-height: 1.6;
        color: #e2e8f0;
    }
    
    /* Metric cards */
    [data-testid="stMetricValue"] { font-size: 1.5rem !important; font-weight: 700 !important; color: #22c55e !important; }
    [data-testid="stMetricLabel"] { color: #94a3b8 !important; font-weight: 500 !important; }
    div[data-testid="metric-container"] {
        background: rgba(30, 41, 59, 0.6);
        border: 1px solid rgba(71, 85, 105, 0.4);
        border-radius: 12px;
        padding: 1rem 1.25rem;
    }
    
    /* Section titles */
    .fp-section-title { font-size: 1rem !important; font-weight: 600 !important; color: #f1f5f9 !important; margin-bottom: 0.5rem !important; }
    
    /* Sidebar */
    [data-testid="stSidebar"] {
        background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%) !important;
    }
    [data-testid="stSidebar"] .stSelectbox label { color: #94a3b8 !important; }
    
    /* Tabs */
    .stTabs [data-baseweb="tab-list"] { background: rgba(30, 41, 59, 0.5) !important; border-radius: 10px !important; gap: 4px !important; }
    .stTabs [data-baseweb="tab"] { color: #94a3b8 !important; border-radius: 8px !important; }
    .stTabs [aria-selected="true"] { background: rgba(34, 197, 94, 0.2) !important; color: #22c55e !important; }
    
    /* DataFrames */
    .stDataFrame { border-radius: 10px !important; overflow: hidden !important; }
    
    /* Dividers and spacing */
    hr { border-color: rgba(71, 85, 105, 0.4) !important; }
</style>
""", unsafe_allow_html=True)

# -------------------------
# FILE DISCOVERY
# -------------------------
# Prefer full files if present; fall back to *_sample.csv.
FILES = {
    "sales": ["sales_transactions.csv", "sales_transactions_sample.csv"],
    "inventory": ["inventory.csv", "inventory_sample.csv"],
    "inventory_txn": ["inventory_transactions.csv", "inventory_transactions_sample.csv"],
    "products": ["products.csv"],
    "pricing": ["product_pricing.csv"],
    "locations": ["locations.csv"],
    "employees": ["employees.csv", "employees_sample.csv"],
    "loyalty": ["loyalty.csv", "loyalty_sample.csv"],
    "financials": ["consolidated_financials.csv"],
}

def pick_existing(candidates):
    for f in candidates:
        try:
            with open(f, "rb"):
                return f
        except Exception:
            continue
    return None

PATHS = {k: pick_existing(v) for k, v in FILES.items()}

missing = [k for k, p in PATHS.items() if p is None and k in ["sales", "inventory", "inventory_txn", "products", "pricing", "locations"]]
if missing:
    st.error(f"Missing required CSV(s): {missing}. Place them next to this app.py.")
    st.stop()

# -------------------------
# OPTIONAL: DuckDB acceleration (reads CSVs without loading all rows)
# -------------------------
try:
    import duckdb  # type: ignore
    HAS_DUCKDB = True
except Exception:
    HAS_DUCKDB = False

# -------------------------
# COLUMN MAP (your provided formats)
# -------------------------
# Sales
SALE_DATE = "transaction_date"
SALE_LOC  = "location_id"
SALE_PROD = "product_id"
SALE_QTY  = "transaction_quantity"
SALE_NET  = "transaction_line_amount"
SALE_RET_QTY = "returned_quantity"
SALE_RET_AMT = "returned_amount"

# Inventory snapshot
INV_LOC   = "location_id"
INV_PROD  = "product_id"
INV_ONH   = "on_hand_qty"
INV_ONO   = "on_order_qty"

# Inventory transactions
TXN_DATE   = "txn_date"
TXN_FROM   = "from_location_id"
TXN_TO     = "to_location_id"
TXN_PROD   = "product_id"
TXN_TYPE   = "txn_type"
TXN_QTY    = "txn_quantity"
TXN_REASON = "reason_code"

# Products
PROD_ID   = "product_id"
PROD_NAME = "product_name"
PROD_CAT  = "product_category"
PROD_BRAND= "product_brand"
PROD_UOM  = "product_unit_of_measure"

# Pricing
PRC_PROD = "product_id"
PRC_START= "price_effective_start_date"
PRC_END  = "price_effective_end_date"
PRC_REG  = "regular_price"
PRC_PROMO= "promo_price"
PRC_COST = "cost"
PRC_PROMO_FLAG = "promo_active_flag"
PRC_ACTIVE = "active_price"

# Locations
LOC_ID   = "location_id"
LOC_NAME = "location_name"
LOC_CITY = "location_city"
LOC_STATE= "location_state"
LOC_SIZE = "store_size"

# -------------------------
# BUSINESS HEURISTICS (explainable)
# -------------------------
PERISHABLE_KEYWORDS = ["produce", "meat", "seafood", "dairy", "bakery", "deli", "fresh", "prepared", "salad"]

SPOILAGE_REASON_KEYWORDS = ["EXPIRED", "SPOIL", "SHRINK", "DAMAGE", "WASTE"]
SPOILAGE_TYPE_KEYWORDS   = ["ADJUST", "SPOIL", "SHRINK", "WASTE"]

# Risk thresholds
DOS_SAFE = 7          # <= 7 days of supply is generally ok for perishables
DOS_MAX  = 28         # 28+ days supply is high risk
TARGET_DOS_PERISHABLE = 14
TARGET_DOS_NONPERISH  = 30

def is_perishable(cat: str, name: str) -> int:
    s = f"{cat} {name}".lower()
    return int(any(k in s for k in PERISHABLE_KEYWORDS))

def contains_any(s: str, keywords) -> bool:
    s = "" if pd.isna(s) else str(s).upper()
    return any(k in s for k in keywords)

# -------------------------
# DATA LOADING
# -------------------------
@st.cache_data(show_spinner=True)
def load_small_dims():
    products = pd.read_csv(PATHS["products"])
    pricing  = pd.read_csv(PATHS["pricing"])
    locations= pd.read_csv(PATHS["locations"])

    # Dates
    pricing[PRC_START] = pd.to_datetime(pricing[PRC_START], errors="coerce")
    pricing[PRC_END]   = pd.to_datetime(pricing[PRC_END], errors="coerce")

    return products, pricing, locations

products, pricing, locations = load_small_dims()

# Build store selector
locations["store_label"] = (
    locations[LOC_ID].astype(str) + " — " +
    locations[LOC_NAME].astype(str) + " (" +
    locations[LOC_CITY].astype(str) + ", " +
    locations[LOC_STATE].astype(str) + ")"
)

store_options = locations[[LOC_ID, "store_label"]].sort_values(LOC_ID)
store_ids = store_options[LOC_ID].tolist()

# Find date range from sales (fast path: duckdb if available, else pandas nrows scan)
@st.cache_data(show_spinner=False)
def get_sales_date_bounds():
    if HAS_DUCKDB:
        con = duckdb.connect()
        q = f"""
        SELECT min({SALE_DATE}) as min_d, max({SALE_DATE}) as max_d
        FROM read_csv_auto('{PATHS["sales"]}', header=true)
        """
        out = con.execute(q).df()
        con.close()
        return pd.to_datetime(out.loc[0, "min_d"], errors="coerce"), pd.to_datetime(out.loc[0, "max_d"], errors="coerce")

    # pandas fallback (loads only one column)
    s = pd.read_csv(PATHS["sales"], usecols=[SALE_DATE])
    s[SALE_DATE] = pd.to_datetime(s[SALE_DATE], errors="coerce")
    return s[SALE_DATE].min(), s[SALE_DATE].max()

min_d, max_d = get_sales_date_bounds()
if pd.isna(min_d) or pd.isna(max_d):
    min_d = pd.Timestamp("2025-01-01")
    max_d = pd.Timestamp.today()

# -------------------------
# CORE AGGREGATIONS
# -------------------------
@st.cache_data(show_spinner=True)
def compute_store_kpis(store_id: int, as_of: pd.Timestamp, lookback_days: int = 28, spoilage_days: int = 90):
    """
    Returns:
      - sku_view: per-product risk + action table for selected store
      - action_summary: counts by action
      - transfer_suggestions: (optional) best-effort transfers from this store to others
    """

    # ---------- inventory snapshot ----------
    inv_cols = [INV_LOC, INV_PROD, INV_ONH, INV_ONO]
    inv = pd.read_csv(PATHS["inventory"], usecols=inv_cols)
    inv_store = inv[inv[INV_LOC] == store_id].copy()
    inv_store.rename(columns={INV_PROD: "product_id", INV_ONH: "on_hand", INV_ONO: "on_order"}, inplace=True)

    # ---------- sales velocity (net of returns) ----------
    start = as_of - pd.Timedelta(days=lookback_days)
    if HAS_DUCKDB:
        con = duckdb.connect()
        q = f"""
        SELECT
            {SALE_PROD} as product_id,
            SUM(COALESCE({SALE_QTY},0) - COALESCE({SALE_RET_QTY},0))::DOUBLE as units_{lookback_days}d,
            SUM(COALESCE({SALE_NET},0) - COALESCE({SALE_RET_AMT},0))::DOUBLE as net_sales_{lookback_days}d
        FROM read_csv_auto('{PATHS["sales"]}', header=true)
        WHERE {SALE_LOC} = {int(store_id)}
          AND {SALE_DATE} >= '{start.date()}'
          AND {SALE_DATE} <= '{as_of.date()}'
        GROUP BY 1
        """
        vel = con.execute(q).df()
        con.close()
    else:
        s_cols = [SALE_DATE, SALE_LOC, SALE_PROD, SALE_QTY, SALE_NET, SALE_RET_QTY, SALE_RET_AMT]
        s = pd.read_csv(PATHS["sales"], usecols=s_cols)
        s[SALE_DATE] = pd.to_datetime(s[SALE_DATE], errors="coerce")
        s = s[(s[SALE_LOC] == store_id) & (s[SALE_DATE] >= start) & (s[SALE_DATE] <= as_of)].copy()
        s["units_net"] = s[SALE_QTY].fillna(0) - s[SALE_RET_QTY].fillna(0)
        s["sales_net"] = s[SALE_NET].fillna(0) - s[SALE_RET_AMT].fillna(0)
        vel = s.groupby(SALE_PROD, as_index=False).agg(
            units_28d=("units_net", "sum"),
            net_sales_28d=("sales_net", "sum"),
        ).rename(columns={SALE_PROD: "product_id"})
        vel.rename(columns={"units_28d": f"units_{lookback_days}d", "net_sales_28d": f"net_sales_{lookback_days}d"}, inplace=True)

    vel[f"avg_units_per_day"] = vel[f"units_{lookback_days}d"] / float(lookback_days)

    # ---------- spoilage / shrink signals ----------
    tstart = as_of - pd.Timedelta(days=spoilage_days)

    txn_cols = [TXN_DATE, TXN_PROD, TXN_QTY, TXN_REASON, TXN_TYPE, TXN_FROM, TXN_TO]
    tx = pd.read_csv(PATHS["inventory_txn"], usecols=[c for c in txn_cols if c is not None])
    tx[TXN_DATE] = pd.to_datetime(tx[TXN_DATE], errors="coerce")

    # "Store-related": txn touching this store as from or to
    tx = tx[(tx[TXN_DATE] >= tstart) & (tx[TXN_DATE] <= as_of)].copy()
    tx_store = tx[(tx[TXN_FROM] == store_id) | (tx[TXN_TO] == store_id)].copy()

    # classify spoilage-like events
    spoil_mask = (
        tx_store[TXN_REASON].astype(str).str.upper().str.contains("|".join(SPOILAGE_REASON_KEYWORDS), na=False)
        | tx_store[TXN_TYPE].astype(str).str.upper().str.contains("|".join(SPOILAGE_TYPE_KEYWORDS), na=False)
    )
    spoil = tx_store[spoil_mask].copy()

    spoil_agg = spoil.groupby(TXN_PROD, as_index=False).agg(
        spoil_events_90d=(TXN_PROD, "size"),
        spoil_qty_90d=(TXN_QTY, "sum"),
    ).rename(columns={TXN_PROD: "product_id"})

    # ---------- active price as-of date ----------
    pr = pricing[[PRC_PROD, PRC_START, PRC_END, PRC_REG, PRC_PROMO, PRC_COST, PRC_PROMO_FLAG, PRC_ACTIVE]].copy()
    pr = pr.rename(columns={PRC_PROD: "product_id", PRC_COST: "unit_cost"})
    pr["start"] = pr[PRC_START]
    pr["end"]   = pr[PRC_END].fillna(pd.Timestamp.max)
    pr = pr[(pr["start"] <= as_of) & (pr["end"] >= as_of)].copy()

    # If multiple price rows active, pick the "best" (promo active first, else latest start)
    pr["promo_active"] = pr[PRC_PROMO_FLAG].fillna(False).astype(bool)
    pr.sort_values(["product_id", "promo_active", "start"], ascending=[True, False, False], inplace=True)
    pr = pr.drop_duplicates("product_id", keep="first")

    pr["sell_price"] = np.where(pr["promo_active"], pr[PRC_PROMO].fillna(pr[PRC_ACTIVE]), pr[PRC_ACTIVE].fillna(pr[PRC_REG]))
    pr["sell_price"] = pr["sell_price"].fillna(pr[PRC_REG]).fillna(pr[PRC_PROMO])

    # ---------- product dims ----------
    p = products[[PROD_ID, PROD_NAME, PROD_CAT, PROD_BRAND, PROD_UOM]].copy()
    p = p.rename(columns={PROD_ID: "product_id", PROD_NAME: "product_name", PROD_CAT: "category", PROD_BRAND: "brand", PROD_UOM: "uom"})
    p["perishable_flag"] = [is_perishable(c, n) for c, n in zip(p["category"].fillna(""), p["product_name"].fillna(""))]

    # ---------- merge ----------
    df = inv_store.merge(vel[["product_id", "avg_units_per_day", f"units_{lookback_days}d", f"net_sales_{lookback_days}d"]],
                         on="product_id", how="left")
    df = df.merge(spoil_agg, on="product_id", how="left")
    df = df.merge(p, on="product_id", how="left")
    df = df.merge(pr[["product_id", "unit_cost", "sell_price", "promo_active"]], on="product_id", how="left")

    for c in ["avg_units_per_day", f"units_{lookback_days}d", f"net_sales_{lookback_days}d", "spoil_events_90d", "spoil_qty_90d", "unit_cost", "sell_price"]:
        if c in df.columns:
            df[c] = df[c].fillna(0.0)

    # ---------- metrics ----------
    df["days_of_supply"] = np.where(df["avg_units_per_day"] > 0, df["on_hand"] / df["avg_units_per_day"], np.nan)

    # Risk score (0–100), explainable:
    dos = df["days_of_supply"].fillna(0).clip(lower=0, upper=999)
    vel_comp = np.clip(1 - (df["avg_units_per_day"] / (df["avg_units_per_day"].quantile(0.90) + 1e-6)), 0, 1)
    dos_comp = np.clip((dos - DOS_SAFE) / max(1, (DOS_MAX - DOS_SAFE)), 0, 1)
    spoil_comp = np.clip(df["spoil_qty_90d"] / (df["spoil_qty_90d"].quantile(0.95) + 1e-6), 0, 1)
    per_comp = df["perishable_flag"].clip(0, 1)

    df["risk_score"] = (45*dos_comp + 25*vel_comp + 20*spoil_comp + 10*per_comp) * 100 / (45+25+20+10)
    df["risk_score"] = df["risk_score"].round(1)

    # Excess units vs target DOS
    target_dos = np.where(df["perishable_flag"] == 1, TARGET_DOS_PERISHABLE, TARGET_DOS_NONPERISH)
    df["excess_units"] = np.maximum(0, df["on_hand"] - target_dos * df["avg_units_per_day"]).round(0)
    df["margin_risk_$"] = (df["excess_units"] * df["unit_cost"]).round(2)

    # Suggested levers
    df["action"] = np.select(
        condlist=[
            (df["risk_score"] >= 75) & (df["perishable_flag"] == 1),
            (df["risk_score"] >= 75),
            (df["risk_score"] >= 60),
            (df["risk_score"] >= 45),
        ],
        choicelist=[
            "Markdown / Transfer / Reduce Replenishment",
            "Reduce Replenishment",
            "Monitor + Adjust Order",
            "Keep Watching",
        ],
        default="OK"
    )

    # A short "why" string that reads well in a demo
    def why_row(r):
        reasons = []
        if r["perishable_flag"] == 1:
            reasons.append("perishable")
        if pd.notna(r["days_of_supply"]) and r["days_of_supply"] >= 21:
            reasons.append(f"high DOS ({r['days_of_supply']:.0f}d)")
        if r["spoil_qty_90d"] > 0:
            reasons.append(f"recent spoil/shrink ({r['spoil_qty_90d']:.0f} units/90d)")
        if r["avg_units_per_day"] > 0 and r["avg_units_per_day"] <= df["avg_units_per_day"].quantile(0.25):
            reasons.append("slow mover")
        return ", ".join(reasons) if reasons else "normal levels"

    df["why"] = df.apply(why_row, axis=1)

    # Sort for the default risk view
    sku_view = df.sort_values(["risk_score", "margin_risk_$"], ascending=[False, False]).reset_index(drop=True)

    # Action summary
    action_summary = sku_view["action"].value_counts().reset_index()
    action_summary.columns = ["Action", "Count"]

    # Transfer suggestions (best effort):
    # Find SKUs with excess here AND low DOS elsewhere (based on inventory + velocity across stores).
    # This is lightweight and demo-ready; in production you'd add lead times, min display qty, etc.
    transfer_suggestions = pd.DataFrame(columns=["product_id", "product_name", "from_store", "to_store", "from_dos", "to_dos", "suggest_units"])

    try:
        # Precompute velocity by store-product (duckdb if available)
        if HAS_DUCKDB:
            con = duckdb.connect()
            qv = f"""
            SELECT
              {SALE_LOC} as location_id,
              {SALE_PROD} as product_id,
              SUM(COALESCE({SALE_QTY},0) - COALESCE({SALE_RET_QTY},0))::DOUBLE as units_{lookback_days}d
            FROM read_csv_auto('{PATHS["sales"]}', header=true)
            WHERE {SALE_DATE} >= '{start.date()}'
              AND {SALE_DATE} <= '{as_of.date()}'
            GROUP BY 1,2
            """
            vsp = con.execute(qv).df()
            con.close()
        else:
            # pandas fallback: this can be heavy on very large files, but ok for prototype.
            s_cols = [SALE_DATE, SALE_LOC, SALE_PROD, SALE_QTY, SALE_RET_QTY]
            s_all = pd.read_csv(PATHS["sales"], usecols=s_cols)
            s_all[SALE_DATE] = pd.to_datetime(s_all[SALE_DATE], errors="coerce")
            s_all = s_all[(s_all[SALE_DATE] >= start) & (s_all[SALE_DATE] <= as_of)].copy()
            s_all["units_net"] = s_all[SALE_QTY].fillna(0) - s_all[SALE_RET_QTY].fillna(0)
            vsp = s_all.groupby([SALE_LOC, SALE_PROD], as_index=False)["units_net"].sum()
            vsp.rename(columns={SALE_LOC: "location_id", SALE_PROD: "product_id", "units_net": f"units_{lookback_days}d"}, inplace=True)

        vsp["avg_units_per_day"] = vsp[f"units_{lookback_days}d"] / float(lookback_days)

        inv_all = pd.read_csv(PATHS["inventory"], usecols=[INV_LOC, INV_PROD, INV_ONH])
        inv_all.rename(columns={INV_LOC: "location_id", INV_PROD: "product_id", INV_ONH: "on_hand"}, inplace=True)

        # join to compute DOS by store-product
        dos_all = inv_all.merge(vsp[["location_id", "product_id", "avg_units_per_day"]], on=["location_id", "product_id"], how="left")
        dos_all["avg_units_per_day"] = dos_all["avg_units_per_day"].fillna(0.0)
        dos_all["dos"] = np.where(dos_all["avg_units_per_day"] > 0, dos_all["on_hand"] / dos_all["avg_units_per_day"], np.nan)

        # candidates: excess here
        excess_here = sku_view[(sku_view["excess_units"] > 0) & (sku_view["risk_score"] >= 60)][["product_id", "excess_units", "days_of_supply"]].copy()
        if len(excess_here) > 0:
            # find best destination store with low DOS for that product
            d = dos_all[dos_all["location_id"] != store_id].copy()
            d = d.merge(excess_here[["product_id"]], on="product_id", how="inner")
            d = d.sort_values(["product_id", "dos"], ascending=[True, True])

            best = d.groupby("product_id", as_index=False).first()
            best = best.rename(columns={"location_id": "to_store", "dos": "to_dos"})

            # attach product names + calculate suggestion
            out = excess_here.merge(best[["product_id", "to_store", "to_dos"]], on="product_id", how="left")
            out["from_store"] = store_id
            out["from_dos"] = out["days_of_supply"]
            out["suggest_units"] = np.minimum(out["excess_units"], np.maximum(0, (TARGET_DOS_PERISHABLE - out["to_dos"]).fillna(0) * 0.0)).fillna(out["excess_units"])
            # simple: suggest up to 25% of excess unless destination is clearly low
            out["suggest_units"] = np.where(out["to_dos"].fillna(999) <= 5, np.minimum(out["excess_units"], (0.6*out["excess_units"]).round(0)), np.minimum(out["excess_units"], (0.25*out["excess_units"]).round(0)))
            out = out.merge(p[["product_id", "product_name"]], on="product_id", how="left")

            transfer_suggestions = out[["product_id", "product_name", "from_store", "to_store", "from_dos", "to_dos", "suggest_units"]].copy()
            transfer_suggestions = transfer_suggestions.sort_values(["suggest_units", "to_dos"], ascending=[False, True]).head(25)
    except Exception:
        # Safe fallback: no transfers if anything goes weird
        pass

    return sku_view, action_summary, transfer_suggestions

# -------------------------
# UI — AI analyst dashboard: “AI looked at your data → here’s how to maximize profit”
# -------------------------

# ---------- Sidebar: store & analysis parameters ----------
with st.sidebar:
    st.markdown("### 🥬 FreshPath")
    st.markdown("**AI Profit Copilot**")
    st.caption("Analyzing your inventory, sales & spoilage data to protect margin.")
    st.divider()
    store = st.selectbox(
        "Store",
        store_ids,
        format_func=lambda x: store_options.set_index(LOC_ID).loc[x, "store_label"],
        key="store_select",
    )
    as_of = st.date_input(
        "As-of date",
        value=max_d.date(),
        min_value=min_d.date(),
        max_value=max_d.date(),
        key="as_of",
    )
    lookback_days = st.slider("Sales lookback (days)", 7, 56, 28, 7, key="lookback")
    spoilage_days = st.slider("Spoilage lookback (days)", 30, 180, 90, 15, key="spoilage")
    use_duckdb = st.toggle(
        "Use DuckDB acceleration (if available)",
        value=HAS_DUCKDB,
        disabled=not HAS_DUCKDB,
        key="duckdb",
    )
    st.divider()
    st.caption("Data: sales, inventory, spoilage/shrink transactions. Recommendations update when you change store or date.")

# Main area title
st.markdown("## 🥬 FreshPath AI Profit Copilot")
st.caption("AI has analyzed your store data. Use the recommendations below to protect margin and reduce waste.")

store_label = store_options.set_index(LOC_ID).loc[store, "store_label"]

if HAS_DUCKDB and not use_duckdb:
    HAS_DUCKDB = False

as_of_ts = pd.to_datetime(as_of)

sku_view, action_summary, transfer_suggestions = compute_store_kpis(int(store), as_of_ts, lookback_days, spoilage_days)

# ---------- Priorities and suggestion builder ----------
high = sku_view[sku_view["risk_score"] >= 75].head(10)
watch = sku_view[(sku_view["risk_score"] >= 60) & (sku_view["risk_score"] < 75)].head(10)

def bullet_from_row(r):
    return f"**{int(r['product_id'])} — {r.get('product_name','')}**: {r['action']} · Risk {r['risk_score']} · On hand {r['on_hand']:.0f} · DOS {r['days_of_supply']:.0f} · ${r['margin_risk_$']:.0f} at risk · _Why: {r['why']}_"


def build_topline_suggestion(
    sku_view: pd.DataFrame,
    action_summary: pd.DataFrame,
    transfer_suggestions: pd.DataFrame,
    store_label: str,
    as_of_ts: pd.Timestamp,
    lookback_days: int,
    spoilage_days: int,
) -> str:
    """
    Generate a single, plain-language suggestion for the store user
    based on the current risk view.
    """
    high = sku_view[sku_view["risk_score"] >= 75]
    watch = sku_view[(sku_view["risk_score"] >= 60) & (sku_view["risk_score"] < 75)]
    n_high = int((sku_view["risk_score"] >= 75).sum())
    n_watch = int(((sku_view["risk_score"] >= 60) & (sku_view["risk_score"] < 75)).sum())
    total_margin_risk = float(sku_view["margin_risk_$"].sum())
    high_margin_risk = float(high["margin_risk_$"].sum()) if len(high) > 0 else 0.0

    if len(high) == 0 and len(watch) == 0:
        return (
            f"For {store_label} on {as_of_ts.date()}, there are no SKUs above the watch threshold "
            f"based on the last {lookback_days} days of sales and {spoilage_days} days of spoilage history. "
            "Focus on keeping shelves full for key items and spot-checking fresh departments, "
            "but there is no immediate spoilage or overstock signal in the data."
        )

    focus = high if len(high) > 0 else watch
    # sku_view is already sorted by risk_score then margin_risk_$, so the first row
    # in this band is the most critical for today.
    top = focus.iloc[0]

    perishable = bool(top.get("perishable_flag", 0) == 1)
    dos = float(top.get("days_of_supply", 0) or 0)
    spoil_qty = float(top.get("spoil_qty_90d", 0) or 0)
    action = str(top.get("action", "Monitor and adjust orders"))
    why = str(top.get("why", "")).rstrip(".")
    risk_band = "high" if top["risk_score"] >= 75 else "elevated"

    product_name = str(top.get("product_name", "")).strip()
    product_display = f"{int(top['product_id'])} – {product_name}" if product_name else f"{int(top['product_id'])}"

    # Decide the primary lever dynamically based on the SKU profile.
    primary_lever: str

    # Check if there is a specific transfer suggestion for this SKU.
    has_transfer = False
    dest_store = None
    if not transfer_suggestions.empty:
        ts_match = transfer_suggestions[transfer_suggestions["product_id"] == top["product_id"]]
        if len(ts_match) > 0:
            has_transfer = True
            dest_store = int(ts_match.iloc[0]["to_store"]) if not pd.isna(ts_match.iloc[0]["to_store"]) else None

    if "Markdown" in action or (perishable and dos >= TARGET_DOS_PERISHABLE * 1.5):
        primary_lever = "run a markdown or short-term promotion and cut back replenishment for this item"
    elif has_transfer:
        if dest_store is not None:
            primary_lever = (
                f"create a transfer from this store to store {dest_store} (which has low days-of-supply) "
                "and trim upcoming orders"
            )
        else:
            primary_lever = "create a transfer to a store with low days-of-supply and trim upcoming orders"
    elif "Reduce Replenishment" in action or (not perishable and dos >= TARGET_DOS_NONPERISH * 1.3):
        primary_lever = "reduce upcoming orders and avoid re-ordering until days-of-supply comes back toward target"
    elif spoil_qty > 0:
        primary_lever = "tighten ordering and increase freshness checks to stop repeat spoil/shrink events"
    else:
        primary_lever = "monitor this item over the next week and bias orders slightly downward if sales stay soft"

    # Build a short second sentence that adapts to how many risky SKUs there are.
    if n_high > 5:
        fleet_sentence = (
            f"There are {n_high} high-risk SKUs in total; tackling the top 3 could remove "
            f"roughly ${min(high_margin_risk, total_margin_risk):,.0f} of margin-at-risk."
        )
    elif n_high > 0:
        fleet_sentence = (
            f"In total you have {n_high} high-risk and {n_watch} watch-list SKUs; "
            "after this item, work through the remaining high-risk items in the list below."
        )
    else:
        fleet_sentence = (
            f"You have no high-risk SKUs, but {n_watch} items in the watch band; "
            "prioritize the top few watch items after addressing this one."
        )

    timeframe_sentence = (
        f"These recommendations are based on the last {lookback_days} days of sales "
        f"and {spoilage_days} days of spoilage/shrink history for this store."
    )

    return (
        f"For {store_label} on {as_of_ts.date()}, your most at-risk item is "
        f"{'perishable ' if perishable else ''}{product_display}, with about {top['on_hand']:.0f} units on hand "
        f"and roughly {dos:.0f} days of supply (risk score {top['risk_score']:.0f}, {risk_band} risk; why: {why}). "
        f"Start today by **{primary_lever}**. {fleet_sentence} "
        f"Across all SKUs, about ${total_margin_risk:,.0f} of margin is currently at risk from potential spoilage "
        f"or overstock. {timeframe_sentence}"
    )


# ---------- “AI has analyzed your data” hero + top recommendation card ----------
st.markdown(
    f'<div class="fp-ai-badge">✓ AI analyzed</div>'
    f'<div class="fp-hero">'
    f'<div class="fp-hero-title">Analysis for {store_label}</div>'
    f'<div class="fp-hero-sub">As of {as_of_ts.date()} · Based on {lookback_days} days of sales & {spoilage_days} days of spoilage data. Recommendations are designed to protect margin and reduce waste.</div>'
    f'</div>',
    unsafe_allow_html=True,
)
suggestion_text = build_topline_suggestion(
    sku_view, action_summary, transfer_suggestions, store_label, as_of_ts, lookback_days, spoilage_days,
)
# Bold the primary lever (single **...** in the text)
parts = suggestion_text.split("**")
if len(parts) == 3:
    suggestion_html = html.escape(parts[0]) + "<strong>" + html.escape(parts[1]) + "</strong>" + html.escape(parts[2])
else:
    suggestion_html = html.escape(suggestion_text)
st.markdown(
    f'<p class="fp-section-title">Today’s top recommendation — maximize profit</p>'
    f'<div class="fp-suggestion-card">{suggestion_html}</div>',
    unsafe_allow_html=True,
)

# ---------- Store snapshot metrics ----------
st.markdown('<p class="fp-section-title">Store snapshot (from latest data)</p>', unsafe_allow_html=True)
m1, m2, m3, m4 = st.columns(4)
m1.metric("SKUs in inventory", f"{len(sku_view):,}")
m2.metric("High-risk SKUs (≥75)", f"{int((sku_view['risk_score'] >= 75).sum()):,}")
m3.metric("Margin at risk ($)", f"{sku_view['margin_risk_$'].sum():,.0f}")
m4.metric("Perishable SKUs", f"{int((sku_view['perishable_flag'] == 1).sum()):,}")

st.subheader("Priorities (from AI analysis)")
st.markdown("**Do these first**")
if len(high) == 0:
    st.success("No SKUs cross the high-risk threshold for this store/date.")
else:
    for _, r in high.iterrows():
        st.markdown("- " + bullet_from_row(r))
st.markdown("**Then monitor**")
if len(watch) == 0:
    st.info("Nothing in the watch band.")
else:
    for _, r in watch.iterrows():
        st.markdown("- " + bullet_from_row(r))

# ---------- tabs ----------
tab1, tab2, tab3 = st.tabs(["📊 SKU risk & actions", "🔄 Transfer opportunities", "📖 How the AI decides"])

with tab1:
    st.subheader("Top spoilage / overstock risks")
    st.caption("SKUs ranked by risk score and margin at risk. Act on high-risk items first to maximize profit.")
    show_cols = [
        "product_id", "product_name", "category", "brand", "perishable_flag",
        "on_hand", "on_order", "avg_units_per_day", "days_of_supply",
        "spoil_qty_90d", "risk_score", "excess_units", "margin_risk_$", "action", "why"
    ]
    st.dataframe(sku_view[show_cols].head(50), use_container_width=True)

    st.subheader("Recommended actions summary")
    st.dataframe(action_summary, use_container_width=True)

with tab2:
    st.subheader("Transfer suggestions")
    st.caption("Move excess inventory to stores with low days-of-supply to protect margin and avoid spoilage.")
    if len(transfer_suggestions) == 0:
        st.info("No transfer suggestions computed (or insufficient data in sample).")
    else:
        st.dataframe(transfer_suggestions, use_container_width=True)

with tab3:
    st.subheader("How the AI decides (explainable)")
    st.markdown(
        """
**Risk score (0–100)** is a weighted blend of four signals so you can trust and act on the recommendations:

- **Days of supply (DOS)**: higher DOS → higher risk (ramps from safe at 7d to max at 28d)
- **Velocity**: slow movers → higher risk (relative to the store’s fast movers)
- **Spoilage/shrink history**: recent spoilage-like inventory transactions raise risk
- **Perishability**: perishables get a boost to risk

These rules are transparent so FreshPath teams can maximize profit with confidence.
        """
    )
    st.markdown("**Current store action bands**")
    st.write(
        {
            "75+": "Markdown / Transfer / Reduce Replenishment",
            "60–74": "Monitor + Adjust Order",
            "45–59": "Keep Watching",
            "<45": "OK",
        }
    )

st.caption("Data: *_sample.csv files use first 1,000 rows. Full CSVs scale to full data. AI recommendations update when you change store or date.")

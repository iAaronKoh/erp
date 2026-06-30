#!/usr/bin/env python3
"""
Local ERP Backend v2.2
FastAPI + SQLite + JWT Auth + RBAC + Module Permissions + Audit Logs + 1688 Scraping
多产品订单 + 自动缺货判断 + 批量操作
"""

import sqlite3, json, os, uuid, shutil, hashlib, secrets, asyncio, re
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional, List
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Depends, status
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# ========== CONFIG ==========
BASE_DIR = Path(__file__).parent
DB_PATH = BASE_DIR / "erp.db"
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
SECRET_KEY = secrets.token_hex(32)

app = FastAPI(title="KOH ERP", version="2.2.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# ========== PERMISSIONS CONFIG ==========
MODULES = ["orders", "products", "categories", "users", "stock", "audit_logs", "stats", "scrape_1688", "system"]
PERM_LEVELS = {"none": 0, "read": 1, "write": 2, "admin": 3}

def get_default_permissions(role: str) -> str:
    if role == "admin":
        return json.dumps({m: "admin" for m in MODULES})
    elif role == "sales":
        return json.dumps({
            "orders": "write", "products": "read", "categories": "read",
            "users": "none", "stock": "read", "audit_logs": "none",
            "stats": "read", "scrape_1688": "none", "system": "none"
        })
    elif role == "purchasing":
        return json.dumps({
            "orders": "write", "products": "write", "categories": "read",
            "users": "none", "stock": "write", "audit_logs": "none",
            "stats": "read", "scrape_1688": "write", "system": "none"
        })
    elif role == "developer":
        return json.dumps({
            "orders": "read", "products": "write", "categories": "write",
            "users": "none", "stock": "read", "audit_logs": "none",
            "stats": "read", "scrape_1688": "write", "system": "none"
        })
    return json.dumps({
        "orders": "write", "products": "write", "categories": "read",
        "users": "none", "stock": "read", "audit_logs": "none",
        "stats": "read", "scrape_1688": "write", "system": "none"
    })

def check_perm(user: dict, module: str, required: str = "read") -> bool:
    if not user:
        return False
    if user.get("r") == "admin":
        return True
    try:
        perms = json.loads(user.get("permissions") or "{}")
    except Exception:
        perms = {}
    level = perms.get(module, "none")
    return PERM_LEVELS.get(level, 0) >= PERM_LEVELS.get(required, 0)

def enrich_user(user: dict) -> dict:
    if not user:
        return None
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id, role, permissions FROM users WHERE username = ?", (user.get("u"),))
    row = c.fetchone()
    conn.close()
    if row:
        user["id"] = row["id"]
        user["r"] = row["role"]
        raw_perms = row["permissions"]
        if raw_perms and raw_perms.strip():
            user["permissions"] = raw_perms
        else:
            user["permissions"] = get_default_permissions(row["role"])
    else:
        user["permissions"] = get_default_permissions(user.get("r", "user"))
    return user

def auth_user(x_token: str) -> dict:
    user = decode_token(x_token)
    if not user:
        raise HTTPException(status_code=401, detail="未登录或令牌已过期")
    return enrich_user(user)

# ========== DB ==========
def get_db():
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def _add_column_if_not_exists(c, table, col, col_def):
    c.execute(f"PRAGMA table_info({table})")
    cols = [r[1] for r in c.fetchall()]
    if col not in cols:
        c.execute(f"ALTER TABLE {table} ADD COLUMN {col} {col_def}")

def init_db():
    conn = get_db()
    c = conn.cursor()

    c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user',
            permissions TEXT, created_at TEXT NOT NULL
        )
    """)
    _add_column_if_not_exists(c, "users", "permissions", "TEXT")

    c.execute("""
        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY, order_no TEXT UNIQUE NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            product TEXT NOT NULL, product_id TEXT,
            amount REAL NOT NULL, qty INTEGER DEFAULT 1,
            recipient TEXT, address TEXT, phone TEXT, country TEXT, note TEXT,
            created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
        )
    """)
    _add_column_if_not_exists(c, "orders", "items", "TEXT DEFAULT '[]'")
    _add_column_if_not_exists(c, "orders", "order_type", "TEXT DEFAULT 'single'")
    _add_column_if_not_exists(c, "orders", "previous_status", "TEXT")

    c.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY, sku TEXT UNIQUE NOT NULL,
            name_cn TEXT NOT NULL, name_en TEXT, description TEXT,
            category_id TEXT, price REAL NOT NULL, stock INTEGER DEFAULT 0,
            sales INTEGER DEFAULT 0, images TEXT DEFAULT '[]',
            source_url TEXT, source_platform TEXT DEFAULT '',
            attributes TEXT DEFAULT '[]', sku_list TEXT DEFAULT '[]',
            detail_images TEXT DEFAULT '[]', created_by TEXT,
            created_at TEXT NOT NULL, updated_at TEXT NOT NULL
        )
    """)
    _add_column_if_not_exists(c, "products", "source_url", "TEXT")
    _add_column_if_not_exists(c, "products", "source_platform", "TEXT DEFAULT ''")
    _add_column_if_not_exists(c, "products", "attributes", "TEXT DEFAULT '[]'")
    _add_column_if_not_exists(c, "products", "sku_list", "TEXT DEFAULT '[]'")
    _add_column_if_not_exists(c, "products", "detail_images", "TEXT DEFAULT '[]'")
    _add_column_if_not_exists(c, "orders", "product_id", "TEXT")
    _add_column_if_not_exists(c, "products", "created_by", "TEXT")

    c.execute("""
        CREATE TABLE IF NOT EXISTS categories (
            id TEXT PRIMARY KEY, name TEXT NOT NULL, parent_id TEXT,
            sort_order INTEGER DEFAULT 0, created_at TEXT NOT NULL
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS stock_logs (
            id TEXT PRIMARY KEY, product_id TEXT NOT NULL,
            change_qty INTEGER NOT NULL, after_qty INTEGER NOT NULL,
            reason TEXT, created_by TEXT, created_at TEXT NOT NULL
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS product_logs (
            id TEXT PRIMARY KEY, product_id TEXT NOT NULL,
            field_name TEXT, old_value TEXT, new_value TEXT,
            changed_by TEXT, changed_at TEXT NOT NULL
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS audit_logs (
            id TEXT PRIMARY KEY, user_id TEXT, username TEXT,
            action TEXT NOT NULL, entity_type TEXT NOT NULL,
            entity_id TEXT, details TEXT, created_at TEXT NOT NULL
        )
    """)

    c.execute("SELECT id, role, permissions FROM users")
    for row in c.fetchall():
        raw = row["permissions"]
        if not raw or not str(raw).strip():
            default_perms = get_default_permissions(row["role"])
            c.execute("UPDATE users SET permissions = ? WHERE id = ?", (default_perms, row["id"]))

    c.execute("SELECT id FROM users WHERE username = 'admin'")
    if not c.fetchone():
        admin_id = "u_" + uuid.uuid4().hex[:12]
        pw_hash = hashlib.sha256("admin123".encode()).hexdigest()
        admin_perms = get_default_permissions("admin")
        c.execute("INSERT INTO users (id, username, password_hash, role, permissions, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                   (admin_id, "admin", pw_hash, "admin", admin_perms, datetime.now().isoformat()))

    conn.commit()
    conn.close()

init_db()

# ========== AUTH ==========
def hash_pw(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()

def create_token(username: str, role: str) -> str:
    import base64
    payload = json.dumps({"u": username, "r": role, "exp": (datetime.now() + timedelta(days=7)).isoformat()})
    sig = hashlib.sha256((payload + SECRET_KEY).encode()).hexdigest()[:16]
    return base64.b64encode(payload.encode()).decode() + "." + sig

def decode_token(token: str) -> Optional[dict]:
    import base64
    try:
        parts = token.split(".")
        if len(parts) != 2: return None
        payload = base64.b64decode(parts[0]).decode()
        sig = parts[1]
        expected = hashlib.sha256((payload + SECRET_KEY).encode()).hexdigest()[:16]
        if sig != expected: return None
        data = json.loads(payload)
        if datetime.fromisoformat(data["exp"]) < datetime.now(): return None
        return data
    except:
        return None

from fastapi import Header
async def require_auth(x_token: str = Header(...)) -> dict:
    user = decode_token(x_token)
    if not user:
        raise HTTPException(status_code=401, detail="未登录或令牌已过期")
    return enrich_user(user)

async def require_admin(x_token: str = Header(...)) -> dict:
    user = await require_auth(x_token)
    if user.get("r") != "admin":
        raise HTTPException(status_code=403, detail="需要管理员权限")
    return user

# ========== AUDIT LOG ==========
def log_action(user: dict, action: str, entity_type: str, entity_id: str, details: dict = None):
    try:
        conn = get_db()
        c = conn.cursor()
        c.execute("SELECT id FROM users WHERE username = ?", (user.get("u"),))
        row = c.fetchone()
        real_user_id = row["id"] if row else user.get("u")
        log_id = "al_" + uuid.uuid4().hex[:12]
        now = datetime.now().isoformat()
        c.execute("""
            INSERT INTO audit_logs (id, user_id, username, action, entity_type, entity_id, details, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (log_id, real_user_id, user.get("u"), action, entity_type, entity_id,
              json.dumps(details or {}, ensure_ascii=False), now))
        conn.commit()
        conn.close()
    except Exception:
        pass

# ========== STOCK LINKAGE ==========
def _get_product_by_id(c, product_id: str) -> Optional[sqlite3.Row]:
    c.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    return c.fetchone()

def _adjust_product_stock(conn, c, product_id: str, change_qty: int, reason: str, user: dict):
    if not product_id:
        return None
    c.execute("SELECT stock, sku FROM products WHERE id = ?", (product_id,))
    row = c.fetchone()
    if not row:
        return None
    current = row["stock"]
    new_stock = current + change_qty
    now = datetime.now().isoformat()
    c.execute("UPDATE products SET stock = ?, updated_at = ? WHERE id = ?", (new_stock, now, product_id))
    log_id = "sl_" + uuid.uuid4().hex[:12]
    c.execute("INSERT INTO stock_logs (id, product_id, change_qty, after_qty, reason, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
              (log_id, product_id, change_qty, new_stock, reason, user.get("u", ""), now))
    return {"product_id": product_id, "stock": new_stock, "sku": row["sku"]}

# ========== PAGINATION HELPER ==========
def paginate(c, base_sql: str, params: list, page: int, limit: int):
    page = max(1, page)
    limit = max(1, min(limit, 200))
    count_sql = f"SELECT COUNT(*) as cnt FROM ({base_sql}) as t"
    c.execute(count_sql, params)
    total = c.fetchone()["cnt"]
    offset = (page - 1) * limit
    c.execute(base_sql + " LIMIT ? OFFSET ?", params + [limit, offset])
    rows = [dict(r) for r in c.fetchall()]
    pages = (total + limit - 1) // limit
    return {"items": rows, "total": total, "page": page, "limit": limit, "pages": pages}

# ========== 1688 SCRAPING ==========
def _extract_item_id(url: str) -> str:
    match = re.search(r"offer/(\d+)\.html", url)
    if match:
        return match.group(1)
    match = re.search(r"/(\d+)\.html", url)
    if match:
        return match.group(1)
    raise ValueError("无法从 URL 中提取商品 ID")

def _scrape_1688_sync(url: str) -> dict:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        raise HTTPException(500, "请先安装 playwright: pip install playwright && playwright install chromium")

    item_id = _extract_item_id(url)
    result = {
        "item_id": item_id, "url": url, "title": None,
        "price_range": None, "min_order": "1件", "company": None,
        "company_url": None, "main_images": [], "sku_list": [],
        "detail_images": [], "attributes": [],
        "crawl_time": datetime.now().isoformat(),
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                       "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            viewport={"width": 1920, "height": 1080},
            locale="zh-CN", bypass_csp=True,
        )
        context.add_init_script("""
            Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
            Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
            window.chrome = { runtime: {} };
        """)
        page = context.new_page()
        page.set_extra_http_headers({
            "Accept-Language": "zh-CN,zh;q=0.9",
            "Referer": "https://www.1688.com/",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        })
        try:
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_function(
                "() => window.context && window.context.result && window.context.result.data",
                timeout=15000
            )
            ctx_data = page.evaluate("() => window.context.result.data")
            if not ctx_data:
                raise ValueError("无法获取页面数据")

            try:
                result["title"] = ctx_data["productTitle"]["fields"]["title"]
            except:
                pass
            try:
                price_model = ctx_data["mainPrice"]["fields"]["priceModel"]
                current_prices = price_model.get("currentPrices", [])
                if current_prices:
                    prices = [p["price"] for p in current_prices]
                    result["price_range"] = f"{min(prices)}-{max(prices)}" if len(prices) > 1 else prices[0]
                else:
                    result["price_range"] = price_model.get("originalPriceDisplay", "")
            except:
                try:
                    sku_scale = ctx_data["Root"]["fields"]["skuModel"]["skuPriceScale"]
                    result["price_range"] = sku_scale
                except:
                    pass
            try:
                shop_info = ctx_data["productTitle"]["fields"]["shopInfo"]
                result["company"] = shop_info.get("companyName", "")
            except:
                try:
                    result["company"] = ctx_data["offerBaseInfo"]["sellerLoginId"]
                except:
                    pass
            try:
                result["company_url"] = ctx_data["Root"]["fields"]["sellerModel"]["winportUrl"]
            except:
                try:
                    result["company_url"] = f"https://winport.1688.com/page/index.html?memberId={ctx_data['offerBaseInfo']['sellerMemberId']}"
                except:
                    pass
            try:
                gallery = ctx_data["gallery"]["fields"]
                main_images = gallery.get("mainImage", [])
                offer_img_list = gallery.get("offerImgList", [])
                all_images = []
                for img in main_images + offer_img_list:
                    if isinstance(img, str) and img not in all_images:
                        all_images.append(img)
                    elif isinstance(img, dict) and img.get("fullPathImageURI"):
                        url = img["fullPathImageURI"]
                        if url not in all_images:
                            all_images.append(url)
                result["main_images"] = all_images[:10]
            except Exception as e:
                result["main_images_error"] = str(e)
            try:
                sku_model = ctx_data["Root"]["fields"]["skuModel"]
                sku_info_map = sku_model.get("skuInfoMap", {})
                for sku_name, sku_data in sku_info_map.items():
                    result["sku_list"].append({
                        "name": sku_name, "price": sku_data.get("price", ""),
                        "stock": str(sku_data.get("canBookCount", "")), "specId": sku_data.get("specId", ""),
                    })
            except Exception as e:
                result["sku_list_error"] = str(e)
            try:
                feature_attrs = ctx_data["offerDetail"]["featureAttributes"]
                for attr in feature_attrs:
                    result["attributes"].append({"key": attr.get("name", ""), "value": attr.get("value", "")})
            except:
                try:
                    cpv = ctx_data["gallery"]["fields"]["CpvEnhance"]
                    for item in cpv.get("decisionCpv", []) + cpv.get("normalCpv", []):
                        result["attributes"].append({
                            "key": item.get("name", ""),
                            "value": ", ".join(item.get("values", [])),
                        })
                except:
                    pass
            try:
                detail_url = ctx_data["description"]["fields"]["detailUrl"]
                if detail_url:
                    _fetch_detail_images(page, detail_url, result)
            except:
                pass
            try:
                sale_num = ctx_data["productTitle"]["fields"].get("saleNum", "")
                if sale_num:
                    result["sale_count"] = sale_num
            except:
                pass
        except Exception as e:
            result["error"] = str(e)
            import traceback
            result["traceback"] = traceback.format_exc()
        finally:
            browser.close()
    return result

def _fetch_detail_images(page, detail_url: str, result: dict):
    try:
        response = page.evaluate(f"""(async () => {{
            try {{ const res = await fetch('{detail_url}'); const text = await res.text(); return text; }}
            catch(e) {{ return e.message; }}
        }})()""")
        img_urls = re.findall(r'https?://[^\s"<>]+\.(?:jpg|jpeg|png|webp)', response)
        seen = set()
        for url in img_urls:
            url = url.replace("\\", "")
            if url not in seen and "alicdn.com" in url:
                seen.add(url)
                result["detail_images"].append(url)
        result["detail_images"] = result["detail_images"][:20]
    except Exception as e:
        result["detail_images_error"] = str(e)

# ========== MODELS ==========
class RegisterReq(BaseModel):
    username: str
    password: str
    role: str = "sales"

class LoginReq(BaseModel):
    username: str
    password: str

class OrderCreate(BaseModel):
    order_no: str
    status: str = "pending"
    items: str = "[]"
    recipient: str = ""
    address: str = ""
    phone: str = ""
    country: str = ""
    note: str = ""

class OrderUpdate(BaseModel):
    order_no: Optional[str] = None
    status: Optional[str] = None
    items: Optional[str] = None
    recipient: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    country: Optional[str] = None
    note: Optional[str] = None

class ProductCreate(BaseModel):
    sku: str
    name_cn: str
    name_en: Optional[str] = ""
    description: Optional[str] = ""
    category_id: Optional[str] = ""
    price: float
    stock: int = 0
    source_url: Optional[str] = ""
    source_platform: Optional[str] = ""
    attributes: Optional[str] = "[]"
    sku_list: Optional[str] = "[]"
    detail_images: Optional[str] = "[]"

class ProductUpdate(BaseModel):
    sku: Optional[str] = None
    name_cn: Optional[str] = None
    name_en: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[str] = None
    price: Optional[float] = None
    stock: Optional[int] = None
    sales: Optional[int] = None
    source_url: Optional[str] = None
    source_platform: Optional[str] = None
    attributes: Optional[str] = None
    sku_list: Optional[str] = None
    detail_images: Optional[str] = None

class CategoryCreate(BaseModel):
    name: str
    parent_id: Optional[str] = ""
    sort_order: int = 0

class StockAdjust(BaseModel):
    change_qty: int
    reason: str = ""

class Scrape1688Req(BaseModel):
    url: str

class UserPermissionsUpdate(BaseModel):
    permissions: dict

# ========== AUTH API ==========
@app.post("/api/auth/register")
def register(data: RegisterReq):
    conn = get_db()
    c = conn.cursor()
    uid = "u_" + uuid.uuid4().hex[:12]
    now = datetime.now().isoformat()
    perms = get_default_permissions(data.role)
    try:
        c.execute("INSERT INTO users (id, username, password_hash, role, permissions, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                  (uid, data.username, hash_pw(data.password), data.role, perms, now))
        conn.commit()
        conn.close()
        return {"ok": True, "username": data.username}
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(400, "用户名已存在")

@app.post("/api/auth/login")
def login(data: LoginReq):
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM users WHERE username = ?", (data.username,))
    row = c.fetchone()
    conn.close()
    if not row or row["password_hash"] != hash_pw(data.password):
        raise HTTPException(401, "用户名或密码错误")
    token = create_token(row["username"], row["role"])
    perms = row["permissions"] or get_default_permissions(row["role"])
    try:
        parsed_perms = json.loads(perms)
    except Exception:
        parsed_perms = json.loads(get_default_permissions(row["role"]))
    return {"token": token, "username": row["username"], "role": row["role"], "permissions": parsed_perms}

@app.get("/api/auth/me")
def me(x_token: str = Header(...)):
    user = auth_user(x_token)
    try:
        perms = json.loads(user.get("permissions") or "{}")
    except Exception:
        perms = {}
    return {"username": user["u"], "role": user["r"], "permissions": perms}

@app.get("/api/users")
def list_users(page: int = 1, limit: int = 20, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "users", "admin"):
        raise HTTPException(403, "没有权限查看用户列表")
    conn = get_db()
    c = conn.cursor()
    sql = "SELECT id, username, role, permissions, created_at FROM users ORDER BY created_at"
    result = paginate(c, sql, [], page, limit)
    conn.close()
    for item in result.get("items", []):
        raw = item.get("permissions")
        if raw and str(raw).strip():
            try:
                item["permissions"] = json.loads(raw)
            except Exception:
                item["permissions"] = json.loads(get_default_permissions(item.get("role", "user")))
        else:
            item["permissions"] = json.loads(get_default_permissions(item.get("role", "user")))
    return result

@app.put("/api/users/{user_id}")
def update_user(user_id: str, data: dict, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "users", "admin"):
        raise HTTPException(403, "没有权限修改用户")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT username, role FROM users WHERE id = ?", (user_id,))
    row = c.fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "用户不存在")
    if row["username"] == user["u"]:
        conn.close()
        raise HTTPException(400, "不能修改自己的角色")
    old_role = row["role"]
    if "role" in data:
        c.execute("UPDATE users SET role = ? WHERE id = ?", (data["role"], user_id))
        c.execute("UPDATE users SET permissions = ? WHERE id = ?", (get_default_permissions(data["role"]), user_id))
    conn.commit()
    conn.close()
    log_action(user, "update", "user", user_id, {"field": "role", "old_value": old_role, "new_value": data.get("role")})
    return {"ok": True}

@app.put("/api/users/{user_id}/permissions")
def update_user_permissions(user_id: str, data: UserPermissionsUpdate, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "users", "admin"):
        raise HTTPException(403, "没有权限修改用户权限")
    for module, level in data.permissions.items():
        if module not in MODULES:
            raise HTTPException(400, f"未知模块: {module}")
        if level not in PERM_LEVELS:
            raise HTTPException(400, f"模块 {module} 的权限级别 {level} 无效")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT username, role, permissions FROM users WHERE id = ?", (user_id,))
    row = c.fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "用户不存在")
    old_perms = row["permissions"] or get_default_permissions(row["role"])
    new_perms = json.dumps(data.permissions, ensure_ascii=False)
    c.execute("UPDATE users SET permissions = ? WHERE id = ?", (new_perms, user_id))
    conn.commit()
    conn.close()
    try:
        old_parsed = json.loads(old_perms)
    except Exception:
        old_parsed = {}
    log_action(user, "update_permissions", "user", user_id, {"old": old_parsed, "new": data.permissions})
    return {"ok": True, "permissions": data.permissions}

@app.delete("/api/users/{user_id}")
def delete_user(user_id: str, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "users", "admin"):
        raise HTTPException(403, "没有权限删除用户")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT username FROM users WHERE id = ?", (user_id,))
    row = c.fetchone()
    target_username = row["username"] if row else None
    c.execute("DELETE FROM users WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    log_action(user, "delete", "user", user_id, {"username": target_username})
    return {"ok": True}

# ========== ORDERS API ==========
@app.get("/api/orders")
def list_orders(status: Optional[str] = None, search: Optional[str] = None, 
                date_from: Optional[str] = None, date_to: Optional[str] = None,
                amount_min: Optional[float] = None, amount_max: Optional[float] = None,
                country: Optional[str] = None, order_type: Optional[str] = None,
                page: int = 1, limit: int = 20, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "orders", "read"):
        raise HTTPException(403, "没有权限查看订单")
    conn = get_db()
    c = conn.cursor()
    sql = "SELECT * FROM orders WHERE 1=1"
    params = []
    if not check_perm(user, "orders", "admin"):
        sql += " AND created_by = ?"
        params.append(user["u"])
    if status:
        sql += " AND status = ?"
        params.append(status)
    if search:
        sql += " AND (order_no LIKE ? OR product LIKE ? OR recipient LIKE ?)"
        params.extend([f"%{search}%", f"%{search}%", f"%{search}%"])
    if date_from:
        sql += " AND date(created_at) >= date(?)"
        params.append(date_from)
    if date_to:
        sql += " AND date(created_at) <= date(?)"
        params.append(date_to)
    if amount_min is not None:
        sql += " AND amount >= ?"
        params.append(amount_min)
    if amount_max is not None:
        sql += " AND amount <= ?"
        params.append(amount_max)
    if country:
        sql += " AND country LIKE ?"
        params.append(f"%{country}%")
    if order_type:
        sql += " AND order_type = ?"
        params.append(order_type)
    sql += " ORDER BY created_at DESC"
    result = paginate(c, sql, params, page, limit)
    conn.close()
    return result

@app.post("/api/orders")
def create_order(data: OrderCreate, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "orders", "write"):
        raise HTTPException(403, "没有权限创建订单")
    try:
        items = json.loads(data.items) if data.items else []
    except:
        items = []
    if not items:
        raise HTTPException(400, "订单至少包含一个产品")
    total_amount = sum(item.get('qty', 1) * item.get('price', 0) for item in items)
    total_qty = sum(item.get('qty', 1) for item in items)
    first_product = items[0].get('product_name', '') if items else ''
    first_product_id = items[0].get('product_id', '') if items else ''
    order_type = 'multi' if len(items) > 1 else 'single'
    conn = get_db()
    c = conn.cursor()
    now = datetime.now().isoformat()
    oid = "o_" + uuid.uuid4().hex[:12]
    try:
        c.execute("""
            INSERT INTO orders (id, order_no, status, product, product_id, amount, qty, items, order_type,
                recipient, address, phone, country, note, created_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (oid, data.order_no, data.status, first_product, first_product_id, total_amount, total_qty,
              json.dumps(items, ensure_ascii=False), order_type,
              data.recipient, data.address, data.phone, data.country, data.note, user["u"], now, now))
        conn.commit()
        c.execute("SELECT * FROM orders WHERE id = ?", (oid,))
        row = dict(c.fetchone())
        conn.close()
        log_action(user, "create", "order", oid, {"order_no": data.order_no, "items": items, "amount": total_amount})
        return row
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(400, "订单号已存在")

@app.get("/api/orders/{order_id}")
def get_order(order_id: str, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "orders", "read"):
        raise HTTPException(403, "没有权限查看订单")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM orders WHERE id = ?", (order_id,))
    row = c.fetchone()
    conn.close()
    if not row:
        raise HTTPException(404, "订单不存在")
    if not check_perm(user, "orders", "admin") and row["created_by"] != user["u"]:
        raise HTTPException(403, "无权访问")
    return dict(row)

@app.put("/api/orders/{order_id}")
def update_order(order_id: str, data: OrderUpdate, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "orders", "write"):
        raise HTTPException(403, "没有权限修改订单")
    conn = get_db()
    c = conn.cursor()
    try:
        c.execute("SELECT * FROM orders WHERE id = ?", (order_id,))
        row = c.fetchone()
        if not row:
            raise HTTPException(404, "订单不存在")
        if not check_perm(user, "orders", "admin") and row["created_by"] != user["u"]:
            raise HTTPException(403, "无权修改")

        current_status = row["status"]
        new_status = data.status if data.status is not None else current_status
        items = json.loads(row["items"] or "[]")

        is_restore = False
        if current_status == "cancelled" and new_status == row.get("previous_status"):
            is_restore = True
            if new_status in ["approved", "purchased"]:
                for item in items:
                    pid = item.get("product_id")
                    qty = item.get("qty", 1)
                    if pid:
                        _adjust_product_stock(conn, c, pid, -qty, f"订单恢复扣减: {row['order_no']}", user)
            updates = ["previous_status = ?"]
            params = [None]
        else:
            valid_flow = {
                "pending": ["pending", "approved", "out_of_stock", "cancelled"],
                "approved": ["approved", "shipped", "cancelled"],
                "out_of_stock": ["out_of_stock", "purchased", "cancelled"],
                "purchased": ["purchased", "approved", "cancelled"],
                "shipped": ["shipped"],
                "cancelled": ["cancelled"]
            }
            if new_status not in valid_flow.get(current_status, []):
                raise HTTPException(400, f"状态流转非法: {current_status} -> {new_status}")

            if current_status == "pending" and new_status == "approved":
                insufficient = []
                for item in items:
                    pid = item.get("product_id")
                    qty = item.get("qty", 1)
                    if pid:
                        c.execute("SELECT stock, sku, name_cn FROM products WHERE id = ?", (pid,))
                        prod = c.fetchone()
                        if not prod or prod["stock"] < qty:
                            insufficient.append({
                                "sku": prod["sku"] if prod else item.get("sku", ""),
                                "name": prod["name_cn"] if prod else item.get("product_name", ""),
                                "need": qty, "stock": prod["stock"] if prod else 0
                            })
                if insufficient:
                    new_status = "out_of_stock"
                else:
                    for item in items:
                        pid = item.get("product_id")
                        qty = item.get("qty", 1)
                        if pid:
                            _adjust_product_stock(conn, c, pid, -qty, f"订单审核扣减: {row['order_no']}", user)
            if current_status == "approved" and new_status == "shipped":
                for item in items:
                    pid = item.get("product_id")
                    qty = item.get("qty", 1)
                    if pid:
                        c.execute("SELECT stock, sku, name_cn FROM products WHERE id = ?", (pid,))
                        prod = c.fetchone()
                        if not prod or prod["stock"] < 0:
                            raise HTTPException(400, f"产品 {prod['name_cn'] if prod else item.get('product_name', '')} 库存为负，无法发货")
                        if prod and prod["stock"] < qty:
                            raise HTTPException(400, f"产品 {prod['name_cn']} 库存不足，无法发货")

            if new_status == "cancelled" and current_status in ["approved", "purchased"]:
                for item in items:
                    pid = item.get("product_id")
                    qty = item.get("qty", 1)
                    if pid:
                        _adjust_product_stock(conn, c, pid, qty, f"订单取消恢复: {row['order_no']}", user)
                updates = ["previous_status = ?"]
                params = [current_status]
            else:
                updates = []
                params = []

        changed = {}
        dump = data.model_dump(exclude_unset=True)

        if data.status is not None and new_status != data.status:
            dump["status"] = new_status

        for field, val in dump.items():
            if val is not None:
                if field == "items":
                    try:
                        items_list = json.loads(val) if isinstance(val, str) else val
                        if items_list:
                            total_amount = sum(i.get('qty',1)*i.get('price',0) for i in items_list)
                            total_qty = sum(i.get('qty',1) for i in items_list)
                            order_type = 'multi' if len(items_list) > 1 else 'single'
                            updates.extend(["amount = ?", "qty = ?", "order_type = ?", "items = ?"])
                            params.extend([total_amount, total_qty, order_type, json.dumps(items_list, ensure_ascii=False)])
                            items = items_list
                            continue
                    except HTTPException:
                        raise
                    except:
                        pass
                updates.append(f"{field} = ?")
                params.append(val)
                old_val = dict(row).get(field)
                if str(old_val or "") != str(val):
                    changed[field] = {"old": str(old_val or ""), "new": str(val)}

        if not updates:
            return dict(row)

        updates.append("updated_at = ?")
        params.append(datetime.now().isoformat())
        params.append(order_id)
        c.execute(f"UPDATE orders SET {', '.join(updates)} WHERE id = ?", params)
        conn.commit()
        c.execute("SELECT * FROM orders WHERE id = ?", (order_id,))
        row = dict(c.fetchone())
        if changed:
            log_action(user, "update", "order", order_id, changed)
        return row
    except HTTPException:
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(500, str(e))
    finally:
        conn.close()
@app.post("/api/orders/{order_id}/restock")
def restock_order(order_id: str, data: dict, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "orders", "write"):
        raise HTTPException(403, "没有权限修改订单")
    if not check_perm(user, "stock", "write"):
        raise HTTPException(403, "没有权限调整库存")
    
    conn = get_db()
    c = conn.cursor()
    try:
        c.execute("SELECT * FROM orders WHERE id = ?", (order_id,))
        row = c.fetchone()
        if not row:
            raise HTTPException(404, "订单不存在")
        if row["status"] != "purchased":
            raise HTTPException(400, "只有已采购(缺货)订单可以补充库存")
        
        stock_updates = data.get("stock_updates", [])
        
        # 1. 只执行入库（补充库存），把缺少的变动件数加上去
        for update in stock_updates:
            product_id = update.get("product_id")
            change_qty = update.get("change_qty", 0)
            if product_id and change_qty > 0:
                _adjust_product_stock(conn, c, product_id, change_qty, f"订单采购到货补充: {row['order_no']}", user)
        
        # 2. 将订单状态变更为已审批 (approved)，不要在这里扣减库存！
        now = datetime.now().isoformat()
        c.execute("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?", ("approved", now, order_id))
        
        conn.commit()
        log_action(user, "restock_order", "order", order_id, {"stock_updates": stock_updates})
        return {"ok": True, "status": "approved"}
        
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(500, str(e))
    finally:
        conn.close()
@app.delete("/api/orders/{order_id}")
def delete_order(order_id: str, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "orders", "admin"):
        raise HTTPException(403, "没有权限删除订单")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM orders WHERE id = ?", (order_id,))
    row = c.fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "订单不存在")
    if not check_perm(user, "orders", "admin") and row["created_by"] != user["u"]:
        conn.close()
        raise HTTPException(403, "无权删除")
    order_dict = dict(row)
    if order_dict.get("status") in ["approved", "purchased"]:
        items = json.loads(order_dict.get("items") or "[]")
        for item in items:
            pid = item.get("product_id")
            qty = item.get("qty", 1)
            if pid:
                try:
                    _adjust_product_stock(conn, c, pid, qty, f"删除订单恢复: {order_dict.get('order_no', '')}", user)
                except HTTPException:
                    pass
    c.execute("DELETE FROM orders WHERE id = ?", (order_id,))
    conn.commit()
    conn.close()
    log_action(user, "delete", "order", order_id, {"order_no": order_dict["order_no"]})
    return {"ok": True}

# ========== PRODUCTS API ==========
@app.get("/api/products")
def list_products(category_id: Optional[str] = None, search: Optional[str] = None,
                  stock_status: Optional[str] = None, price_min: Optional[float] = None,
                  price_max: Optional[float] = None, source_platform: Optional[str] = None,
                  page: int = 1, limit: int = 20, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "read"):
        raise HTTPException(403, "没有权限查看产品")
    conn = get_db()
    c = conn.cursor()
    sql = "SELECT * FROM products WHERE 1=1"
    params = []
    if category_id:
        sql += " AND category_id = ?"
        params.append(category_id)
    if search:
        sql += " AND (sku LIKE ? OR name_cn LIKE ? OR name_en LIKE ?)"
        params.extend([f"%{search}%", f"%{search}%", f"%{search}%"])
    if stock_status:
        if stock_status == 'in_stock':
            sql += " AND stock > 0"
        elif stock_status == 'low_stock':
            sql += " AND stock > 0 AND stock < 20"
        elif stock_status == 'out_of_stock':
            sql += " AND stock <= 0"
    if price_min is not None:
        sql += " AND price >= ?"
        params.append(price_min)
    if price_max is not None:
        sql += " AND price <= ?"
        params.append(price_max)
    if source_platform:
        if source_platform == 'manual':
            sql += " AND (source_platform = '' OR source_platform IS NULL)"
        else:
            sql += " AND source_platform = ?"
            params.append(source_platform)
    sql += " ORDER BY created_at DESC"
    result = paginate(c, sql, params, page, limit)
    conn.close()
    return result

@app.post("/api/products")
def create_product(data: ProductCreate, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "write"):
        raise HTTPException(403, "没有权限创建产品")
    conn = get_db()
    c = conn.cursor()
    now = datetime.now().isoformat()
    pid = "p_" + uuid.uuid4().hex[:12]
    try:
        c.execute("""
            INSERT INTO products (id, sku, name_cn, name_en, description, category_id, price, stock, sales, images,
                source_url, source_platform, attributes, sku_list, detail_images, created_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (pid, data.sku, data.name_cn, data.name_en or "", data.description or "",
              data.category_id or "", data.price, data.stock, 0, "[]",
              data.source_url or "", data.source_platform or "", data.attributes or "[]", data.sku_list or "[]", data.detail_images or "[]",
              user.get("u", ""), now, now))
        conn.commit()
        c.execute("SELECT * FROM products WHERE id = ?", (pid,))
        row = dict(c.fetchone())
        conn.close()
        log_action(user, "create", "product", pid, {"sku": data.sku, "name_cn": data.name_cn, "price": data.price})
        return row
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(400, "SKU 已存在")

@app.get("/api/products/{product_id}")
def get_product(product_id: str, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "read"):
        raise HTTPException(403, "没有权限查看产品")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = c.fetchone()
    conn.close()
    if not row:
        raise HTTPException(404, "产品不存在")
    return dict(row)

@app.put("/api/products/{product_id}")
def update_product(product_id: str, data: ProductUpdate, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "write"):
        raise HTTPException(403, "没有权限修改产品")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    old_row = c.fetchone()
    if not old_row:
        conn.close()
        raise HTTPException(404, "产品不存在")
    old_data = dict(old_row)

    updates = []
    params = []
    changed_fields = []
    changed_audit = {}
    for field, val in data.model_dump(exclude_unset=True).items():
        if val is not None:
            updates.append(f"{field} = ?")
            params.append(val)
            old_val = old_data.get(field)
            if str(old_val or "") != str(val):
                changed_fields.append({"field": field, "old": str(old_val or ""), "new": str(val)})
                changed_audit[field] = {"old": str(old_val or ""), "new": str(val)}

    if not updates:
        conn.close()
        return old_data

    updates.append("updated_at = ?")
    params.append(datetime.now().isoformat())
    params.append(product_id)
    c.execute(f"UPDATE products SET {', '.join(updates)} WHERE id = ?", params)

    for change in changed_fields:
        log_id = "pl_" + uuid.uuid4().hex[:12]
        c.execute("""
            INSERT INTO product_logs (id, product_id, field_name, old_value, new_value, changed_by, changed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (log_id, product_id, change["field"], change["old"], change["new"], user["u"], datetime.now().isoformat()))

    conn.commit()
    c.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = dict(c.fetchone())
    conn.close()
    if changed_audit:
        log_action(user, "update", "product", product_id, changed_audit)
    return row

@app.delete("/api/products/{product_id}")
def delete_product(product_id: str, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "write"):
        raise HTTPException(403, "没有权限删除产品")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT sku, images, created_by FROM products WHERE id = ?", (product_id,))
    row = c.fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "产品不存在")
    if not check_perm(user, "products", "admin") and row["created_by"] != user.get("u"):
        conn.close()
        raise HTTPException(403, "没有权限删除此产品")
    sku = row["sku"]
    if row["images"]:
        for img in json.loads(row["images"] or "[]"):
            path = UPLOAD_DIR / img
            if path.exists(): path.unlink()
    c.execute("DELETE FROM products WHERE id = ?", (product_id,))
    conn.commit()
    conn.close()
    log_action(user, "delete", "product", product_id, {"sku": sku})
    return {"ok": True}

@app.post("/api/products/{product_id}/images")
def upload_image(product_id: str, file: UploadFile = File(...), x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "write"):
        raise HTTPException(403, "没有权限上传图片")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT images FROM products WHERE id = ?", (product_id,))
    row = c.fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "产品不存在")
    images = json.loads(row["images"] or "[]")
    if len(images) >= 9:
        conn.close()
        raise HTTPException(400, "最多上传9张图片")
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["jpg", "jpeg", "png", "webp", "gif"]:
        conn.close()
        raise HTTPException(400, "仅支持 jpg/png/webp/gif")
    filename = f"{product_id}_{uuid.uuid4().hex[:8]}.{ext}"
    path = UPLOAD_DIR / filename
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    images.append(filename)
    c.execute("UPDATE products SET images = ?, updated_at = ? WHERE id = ?",
              (json.dumps(images), datetime.now().isoformat(), product_id))
    conn.commit()
    conn.close()
    log_action(user, "upload_image", "product", product_id, {"filename": filename, "total_images": len(images)})
    return {"filename": filename, "images": images}

@app.post("/api/products/{product_id}/images/batch")
def upload_images_batch(product_id: str, files: List[UploadFile] = File(...), x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "write"):
        raise HTTPException(403, "没有权限上传图片")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT images FROM products WHERE id = ?", (product_id,))
    row = c.fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "产品不存在")
    images = json.loads(row["images"] or "[]")
    uploaded = []
    for file in files:
        if len(images) >= 9:
            break
        ext = file.filename.split(".")[-1].lower()
        if ext not in ["jpg", "jpeg", "png", "webp", "gif"]:
            continue
        filename = f"{product_id}_{uuid.uuid4().hex[:8]}.{ext}"
        path = UPLOAD_DIR / filename
        with open(path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        images.append(filename)
        uploaded.append(filename)
    c.execute("UPDATE products SET images = ?, updated_at = ? WHERE id = ?",
              (json.dumps(images), datetime.now().isoformat(), product_id))
    conn.commit()
    conn.close()
    log_action(user, "upload_image_batch", "product", product_id, {"uploaded": uploaded, "total_images": len(images)})
    return {"uploaded": uploaded, "images": images}

@app.delete("/api/products/{product_id}/images/{filename}")
def delete_image(product_id: str, filename: str, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "write"):
        raise HTTPException(403, "没有权限删除图片")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT images FROM products WHERE id = ?", (product_id,))
    row = c.fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "产品不存在")
    images = json.loads(row["images"] or "[]")
    if filename in images:
        images.remove(filename)
        path = UPLOAD_DIR / filename
        if path.exists(): path.unlink()
    c.execute("UPDATE products SET images = ?, updated_at = ? WHERE id = ?",
              (json.dumps(images), datetime.now().isoformat(), product_id))
    conn.commit()
    conn.close()
    log_action(user, "delete_image", "product", product_id, {"filename": filename})
    return {"images": images}

@app.post("/api/products/{product_id}/stock")
def adjust_stock(product_id: str, data: StockAdjust, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "stock", "write"):
        raise HTTPException(403, "没有权限调整库存")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT stock, sku FROM products WHERE id = ?", (product_id,))
    row = c.fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "产品不存在")
    current = row["stock"]
    sku = row["sku"]
    new_stock = current + data.change_qty
    now = datetime.now().isoformat()
    c.execute("UPDATE products SET stock = ?, updated_at = ? WHERE id = ?", (new_stock, now, product_id))
    log_id = "sl_" + uuid.uuid4().hex[:12]
    c.execute("INSERT INTO stock_logs (id, product_id, change_qty, after_qty, reason, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
              (log_id, product_id, data.change_qty, new_stock, data.reason, user["u"], now))
    conn.commit()
    conn.close()
    log_action(user, "adjust_stock", "product", product_id, {"sku": sku, "change": data.change_qty, "after": new_stock, "reason": data.reason})
    return {"product_id": product_id, "stock": new_stock}

@app.get("/api/products/{product_id}/stock-logs")
def stock_logs(product_id: str, page: int = 1, limit: int = 20, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "stock", "read"):
        raise HTTPException(403, "没有权限查看库存日志")
    conn = get_db()
    c = conn.cursor()
    sql = "SELECT * FROM stock_logs WHERE product_id = ? ORDER BY created_at DESC"
    result = paginate(c, sql, [product_id], page, limit)
    conn.close()
    return result

@app.get("/api/products/{product_id}/logs")
def product_logs(product_id: str, page: int = 1, limit: int = 20, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "read"):
        raise HTTPException(403, "没有权限查看产品日志")
    conn = get_db()
    c = conn.cursor()
    sql = "SELECT * FROM product_logs WHERE product_id = ? ORDER BY changed_at DESC"
    result = paginate(c, sql, [product_id], page, limit)
    conn.close()
    return result

# ========== 1688 SCRAPE API ==========
@app.post("/api/products/scrape-1688")
async def scrape_1688(data: Scrape1688Req, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "scrape_1688", "write"):
        raise HTTPException(403, "没有权限使用1688采集功能")
    url = data.url.strip()
    if not url.startswith("http"):
        raise HTTPException(400, "请输入有效的URL链接")
    try:
        result = await asyncio.to_thread(_scrape_1688_sync, url)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"采集失败: {str(e)}")
    log_action(user, "scrape_1688", "system", "1688", {"url": url, "title": result.get("title")})
    return result

# ========== CATEGORIES API ==========
@app.get("/api/categories")
def list_categories(page: int = 1, limit: int = 50, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "categories", "read"):
        raise HTTPException(403, "没有权限查看分类")
    conn = get_db()
    c = conn.cursor()
    sql = "SELECT * FROM categories ORDER BY sort_order, created_at"
    result = paginate(c, sql, [], page, limit)
    conn.close()
    return result

@app.post("/api/categories")
def create_category(data: CategoryCreate, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "categories", "admin"):
        raise HTTPException(403, "没有权限创建分类")
    conn = get_db()
    c = conn.cursor()
    cid = "c_" + uuid.uuid4().hex[:12]
    now = datetime.now().isoformat()
    c.execute("INSERT INTO categories (id, name, parent_id, sort_order, created_at) VALUES (?, ?, ?, ?, ?)",
              (cid, data.name, data.parent_id or "", data.sort_order, now))
    conn.commit()
    c.execute("SELECT * FROM categories WHERE id = ?", (cid,))
    row = dict(c.fetchone())
    conn.close()
    log_action(user, "create", "category", cid, {"name": data.name})
    return row

@app.put("/api/categories/{category_id}")
def update_category(category_id: str, data: CategoryCreate, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "categories", "admin"):
        raise HTTPException(403, "没有权限修改分类")
    conn = get_db()
    c = conn.cursor()
    c.execute("UPDATE categories SET name = ?, parent_id = ?, sort_order = ? WHERE id = ?",
              (data.name, data.parent_id or "", data.sort_order, category_id))
    conn.commit()
    c.execute("SELECT * FROM categories WHERE id = ?", (category_id,))
    row = dict(c.fetchone())
    conn.close()
    log_action(user, "update", "category", category_id, {"name": data.name})
    return row

@app.delete("/api/categories/{category_id}")
def delete_category(category_id: str, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "categories", "admin"):
        raise HTTPException(403, "没有权限删除分类")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT name FROM categories WHERE id = ?", (category_id,))
    row = c.fetchone()
    cat_name = row["name"] if row else None
    c.execute("UPDATE products SET category_id = '' WHERE category_id = ?", (category_id,))
    c.execute("DELETE FROM categories WHERE id = ?", (category_id,))
    conn.commit()
    conn.close()
    log_action(user, "delete", "category", category_id, {"name": cat_name})
    return {"ok": True}

# ========== STATS API ==========
@app.get("/api/stats")
def get_stats(x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "stats", "read"):
        raise HTTPException(403, "没有权限查看统计")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT COUNT(*) as cnt FROM orders WHERE date(created_at) = date('now')")
    today_orders = c.fetchone()["cnt"]
    c.execute("SELECT COALESCE(SUM(amount), 0) as total FROM orders WHERE date(created_at) = date('now')")
    today_sales = c.fetchone()["total"]
    c.execute("SELECT COUNT(*) as cnt FROM orders WHERE status IN ('pending')")
    pending = c.fetchone()["cnt"]
    c.execute("SELECT COUNT(*) as cnt FROM orders WHERE status IN ('out_of_stock')")
    out_of_stock = c.fetchone()["cnt"]
    c.execute("SELECT COUNT(*) as cnt FROM products")
    product_count = c.fetchone()["cnt"]
    c.execute("SELECT COUNT(*) as cnt FROM products WHERE stock < 20")
    low_stock = c.fetchone()["cnt"]
    conn.close()
    return {"today_orders": today_orders, "today_sales": today_sales, "pending": pending,
            "out_of_stock": out_of_stock, "product_count": product_count, "low_stock": low_stock}

# ========== EXPORT / IMPORT ==========
@app.get("/api/export")
def export_all(x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "system", "admin"):
        raise HTTPException(403, "没有权限导出数据")
    conn = get_db()
    c = conn.cursor()
    data = {}
    for table in ["orders", "products", "categories", "stock_logs", "users", "audit_logs"]:
        c.execute(f"SELECT * FROM {table}")
        data[table] = [dict(r) for r in c.fetchall()]
    conn.close()
    log_action(user, "export", "system", "all", {"tables": list(data.keys())})
    return data

@app.post("/api/import")
def import_all(data: dict, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "system", "admin"):
        raise HTTPException(403, "没有权限导入数据")
    conn = get_db()
    c = conn.cursor()
    for table in ["orders", "products", "categories", "stock_logs", "users", "audit_logs"]:
        c.execute(f"DELETE FROM {table}")
        if table in data:
            for row in data[table]:
                cols = list(row.keys())
                vals = list(row.values())
                placeholders = ",".join(["?"] * len(cols))
                c.execute(f"INSERT INTO {table} ({','.join(cols)}) VALUES ({placeholders})", vals)
    conn.commit()
    conn.close()
    log_action(user, "import", "system", "all", {"tables": list(data.keys())})
    return {"ok": True}

@app.get("/uploads/{filename}")
def serve_image(filename: str):
    path = UPLOAD_DIR / filename
    if not path.exists(): raise HTTPException(404, "图片不存在")
    return FileResponse(path)

# ========== AUDIT LOGS API ==========
@app.get("/api/audit-logs")
def list_audit_logs(user_id: Optional[str] = None, entity_type: Optional[str] = None, page: int = 1, limit: int = 20, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "audit_logs", "read"):
        raise HTTPException(403, "没有权限查看操作日志")
    conn = get_db()
    c = conn.cursor()
    if user_id:
        c.execute("SELECT username FROM users WHERE id = ?", (user_id,))
        row = c.fetchone()
        target_username = row["username"] if row else user_id
        if not check_perm(user, "audit_logs", "admin") and target_username != user.get("u"):
            conn.close()
            raise HTTPException(403, "只能查看自己的操作日志")
    sql = "SELECT * FROM audit_logs WHERE 1=1"
    params = []
    if user_id:
        sql += " AND user_id = ?"
        params.append(user_id)
    if entity_type:
        sql += " AND entity_type = ?"
        params.append(entity_type)
    sql += " ORDER BY created_at DESC"
    result = paginate(c, sql, params, page, limit)
    conn.close()
    return result

@app.get("/api/audit-logs/user/{user_id}")
def user_audit_logs(user_id: str, page: int = 1, limit: int = 20, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "audit_logs", "read"):
        raise HTTPException(403, "没有权限查看操作日志")
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT username FROM users WHERE id = ?", (user_id,))
    row = c.fetchone()
    target_username = row["username"] if row else user_id
    if not check_perm(user, "audit_logs", "admin") and target_username != user.get("u"):
        conn.close()
        raise HTTPException(403, "只能查看自己的操作日志")
    sql = "SELECT * FROM audit_logs WHERE user_id = ? ORDER BY created_at DESC"
    result = paginate(c, sql, [user_id], page, limit)
    conn.close()
    return result

# ========== BATCH OPERATIONS ==========
@app.post("/api/orders/batch-delete")
def batch_delete_orders(data: dict, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "orders", "admin"):
        raise HTTPException(403, "没有权限批量删除订单")
    ids = data.get("ids", [])
    if not ids:
        raise HTTPException(400, "未选择订单")
    conn = get_db()
    c = conn.cursor()
    deleted = 0
    for oid in ids:
        c.execute("SELECT * FROM orders WHERE id = ?", (oid,))
        row = c.fetchone()
        if row:
            order_dict = dict(row)
            if order_dict.get("status") in ["approved", "purchased"]:
                items = json.loads(order_dict.get("items") or "[]")
                for item in items:
                    pid = item.get("product_id")
                    qty = item.get("qty", 1)
                    if pid:
                        try:
                            _adjust_product_stock(conn, c, pid, qty, f"批量删除订单恢复: {order_dict.get('order_no', '')}", user)
                        except HTTPException:
                            pass
            c.execute("DELETE FROM orders WHERE id = ?", (oid,))
            deleted += 1
            log_action(user, "delete", "order", oid, {"order_no": order_dict["order_no"], "batch": True})
    conn.commit()
    conn.close()
    return {"ok": True, "deleted": deleted}

@app.post("/api/orders/batch-update-status")
def batch_update_order_status(data: dict, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "orders", "write"):
        raise HTTPException(403, "没有权限批量更新订单")
    ids = data.get("ids", [])
    new_status = data.get("status")
    if not ids or not new_status:
        raise HTTPException(400, "参数错误")
    conn = get_db()
    c = conn.cursor()
    results = {"success": [], "failed": []}
    for oid in ids:
        try:
            c.execute("SELECT * FROM orders WHERE id = ?", (oid,))
            row = c.fetchone()
            if not row:
                results["failed"].append({"id": oid, "reason": "订单不存在"})
                continue
            current_status = row["status"]
            order_dict = dict(row)
            items = json.loads(order_dict.get("items") or "[]")
            valid_flow = {
                "pending": ["pending", "approved", "out_of_stock", "cancelled"],
                "approved": ["approved", "shipped", "cancelled"],
                "out_of_stock": ["out_of_stock", "purchased", "cancelled"],
                "purchased": ["purchased", "approved", "cancelled"],
                "shipped": ["shipped"],
                "cancelled": ["cancelled"]
            }
            if new_status not in valid_flow.get(current_status, []):
                results["failed"].append({"id": oid, "reason": f"状态流转非法: {current_status} -> {new_status}"})
                continue
            if current_status == "pending" and new_status == "approved":
                insufficient = []
                for item in items:
                    pid = item.get("product_id")
                    qty = item.get("qty", 1)
                    if pid:
                        c.execute("SELECT stock, sku, name_cn FROM products WHERE id = ?", (pid,))
                        prod = c.fetchone()
                        if not prod or prod["stock"] < qty:
                            insufficient.append({"sku": prod["sku"] if prod else "", "name": prod["name_cn"] if prod else ""})
                if insufficient:
                    c.execute("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?", ("out_of_stock", datetime.now().isoformat(), oid))
                    results["success"].append({"id": oid, "status": "out_of_stock", "note": "库存不足自动转缺货"})
                    continue
                else:
                    for item in items:
                        pid = item.get("product_id")
                        qty = item.get("qty", 1)
                        if pid:
                            _adjust_product_stock(conn, c, pid, -qty, f"批量审核扣减: {order_dict['order_no']}", user)
            if new_status == "cancelled" and current_status == "approved":
                for item in items:
                    pid = item.get("product_id")
                    qty = item.get("qty", 1)
                    if pid:
                        _adjust_product_stock(conn, c, pid, qty, f"批量取消恢复: {order_dict['order_no']}", user)
                c.execute("UPDATE orders SET previous_status = ? WHERE id = ?", (current_status, oid))
            c.execute("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?", (new_status, datetime.now().isoformat(), oid))
            results["success"].append({"id": oid, "status": new_status})
            log_action(user, "update", "order", oid, {"status": new_status, "batch": True})
        except Exception as e:
            results["failed"].append({"id": oid, "reason": str(e)})
    conn.commit()
    conn.close()
    return {"ok": True, "results": results}

@app.post("/api/products/batch-delete")
def batch_delete_products(data: dict, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "admin"):
        raise HTTPException(403, "没有权限批量删除产品")
    ids = data.get("ids", [])
    if not ids:
        raise HTTPException(400, "未选择产品")
    conn = get_db()
    c = conn.cursor()
    deleted = 0
    for pid in ids:
        c.execute("SELECT sku, images, created_by FROM products WHERE id = ?", (pid,))
        row = c.fetchone()
        if not row:
            continue
        if not check_perm(user, "products", "admin") and row["created_by"] != user.get("u"):
            continue
        sku = row["sku"]
        if row["images"]:
            for img in json.loads(row["images"] or "[]"):
                path = UPLOAD_DIR / img
                if path.exists(): path.unlink()
        c.execute("DELETE FROM products WHERE id = ?", (pid,))
        deleted += 1
        log_action(user, "delete", "product", pid, {"sku": sku, "batch": True})
    conn.commit()
    conn.close()
    return {"ok": True, "deleted": deleted}

@app.post("/api/products/batch-update-category")
def batch_update_product_category(data: dict, x_token: str = Header(...)):
    user = auth_user(x_token)
    if not check_perm(user, "products", "write"):
        raise HTTPException(403, "没有权限批量更新产品")
    ids = data.get("ids", [])
    category_id = data.get("category_id")
    if not ids:
        raise HTTPException(400, "未选择产品")
    conn = get_db()
    c = conn.cursor()
    updated = 0
    now = datetime.now().isoformat()
    for pid in ids:
        c.execute("UPDATE products SET category_id = ?, updated_at = ? WHERE id = ?", (category_id or "", now, pid))
        if c.rowcount > 0:
            updated += 1
            log_action(user, "update", "product", pid, {"category_id": category_id, "batch": True})
    conn.commit()
    conn.close()
    return {"ok": True, "updated": updated}
# =====================================================================
# 🚀 KOH ERP v2.2 - 增量功能扩展包（请直接复制并追加至 backend.py 文件末尾）
# =====================================================================

@app.get("/api/stock/low-alerts")
def get_low_stock_alerts(threshold: int = 10, x_token: str = Header(...)):
    """
    【新功能 1】全自动库存熔断预警中心
    扫描所有商品，精准捕获低于安全水位（默认10件）的爆款或紧缺SKU
    """
    user = auth_user(x_token)
    if not check_perm(user, "stock", "read"):
        raise HTTPException(403, "您没有权限查看库存预警数据")
    
    conn = get_db()
    c = conn.cursor()
    c.execute("""
        SELECT id, sku, name_cn, stock, price, category_id 
        FROM products 
        WHERE stock <= ? 
        ORDER BY stock ASC
    """, (threshold,))
    rows = c.fetchall()
    conn.close()
    
    return [
        {
            "id": r["id"], 
            "sku": r["sku"], 
            "name_cn": r["name_cn"], 
            "stock": r["stock"], 
            "price": r["price"]
        } for r in rows
    ]

@app.get("/api/stats/advanced-dashboard")
def get_advanced_dashboard_stats(x_token: str = Header(...)):
    """
    【新功能 2】高价值多维销售趋势分析接口
    聚合计算最近7天内不含取消订单的每日精确营收额，并计算出销售量前 5 的常青青商品排行
    """
    user = auth_user(x_token)
    if not check_perm(user, "stats", "read"):
        raise HTTPException(403, "您没有权限查看统计趋势大屏")
    
    conn = get_db()
    c = conn.cursor()
    
    # 1. 聚合计算近7日每日真实流水与订单成交量
    c.execute("""
        SELECT date(created_at) as sales_date, SUM(amount) as daily_total, COUNT(id) as order_count
        FROM orders 
        WHERE status != 'cancelled' AND created_at >= date('now', '-7 days')
        GROUP BY sales_date
        ORDER BY sales_date ASC
    """)
    trend_rows = c.fetchall()
    trends = [{"date": r["sales_date"], "total": r["daily_total"], "count": r["order_count"]} for r in trend_rows]
    
    # 2. 深度分析：爆款销售排行榜 Top 5
    c.execute("""
        SELECT product, SUM(qty) as total_qty, SUM(amount) as total_revenue
        FROM orders
        WHERE status != 'cancelled'
        GROUP BY product
        ORDER BY total_qty DESC
        LIMIT 5
    """)
    top_rows = c.fetchall()
    top_products = [{"name": r["product"], "qty": r["total_qty"], "revenue": r["total_revenue"]} for r in top_rows]
    
    conn.close()
    return {
        "trends": trends,
        "top_products": top_products
    }
# ========== MAIN ==========
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
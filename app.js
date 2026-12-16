/* =========================================
   سوقي Souqi - التطبيق الرئيسي
   ========================================= */

const SUPABASE_URL = "https://zddewidbalgqrrummdjn.supabase.co";
const SUPABASE_KEY = "sb_publishable_CPnDjQWD475d919MW1q6wQ_Kofi5pGv";

if (!window.supabase) {
  alert("تعذر تحميل Supabase. تحقق من الإنترنت.");
  throw new Error("Supabase library not loaded");
}

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

let currentUser = null;
let currentRole = null;
let products = [];
let cart = [];

const $ = (id) => document.getElementById(id);

/* الأدوات المساعدة */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatPrice(price) {
  return new Intl.NumberFormat("ar-SY", {
    maximumFractionDigits: 0
  }).format(Number(price) || 0) + " ل.س";
}

function safeImageURL(url) {
  try {
    const parsed = new URL(String(url || ""), window.location.href);
    if (["https:", "http:"].includes(parsed.protocol)) {
      return escapeHTML(parsed.href);
    }
  } catch (error) {
    console.warn("Invalid image URL");
  }
  return "";
}

function showToast(message) {
  const toast = $("toast");
  if (!toast) {
    alert(message);
    return;
  }

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => toast.classList.remove("show"), 3000);
}

/* صور المنتجات المرفوعة في سوقي */

const PRODUCT_IMAGE_GROUPS = {
  pubg: [
    "pubg_uc_01.svg", "pubg_uc_02.svg", "pubg_uc_03.svg",
    "pubg_uc_04.svg", "pubg_uc_05.svg"
  ],
  freefire: [
    "freefire_01.svg", "freefire_02.svg",
    "freefire_03.svg", "freefire_04.svg"
  ],
  roblox: ["roblox_01.svg", "roblox_02.svg"],
  google: ["googleplay_01.svg", "googleplay_02.svg", "googleplay_03.svg"],
  cases: ["case_01.svg", "case_02.svg"],
  chargers: ["charger_01.svg", "charger_02.svg"],
  cables: ["cable_01.svg", "cable_02.svg"],
  earbuds: ["earbuds_01.svg"],
  headphones: ["headphones_01.svg"],
  power: ["powerbank_01.svg"],
  accessories: ["accessory_01.svg"]
};

function getProductImage(product) { 
   // استخدم رابط الصورة الذي أدخله المدير أولاً.
  const savedImage = safeImageURL(product.image_url);
  if (savedImage) return savedImage;
  const text = [
    product.name || "",
    product.category || "",
    product.description || ""
  ].join(" ").toLowerCase();

  let group = null;

  if (/pubg|ببجي|شدات/.test(text)) group = "pubg";
  else if (/free\s*fire|freefire|فري\s*فاير|جواهر/.test(text)) group = "freefire";
  else if (/roblox|روبلوكس|robux/.test(text)) group = "roblox";
  else if (/google\s*play|جوجل\s*بلاي|بطاقة جوجل/.test(text)) group = "google";
  else if (/سماعة رأس|هيدفون|headphone/.test(text)) group = "headphones";
  else if (/سماعات|ايربود|earbud|بلوتوث/.test(text)) group = "earbuds";
  else if (/باور.?بانك|power.?bank/.test(text)) group = "power";
  else if (/شاحن|charger/.test(text)) group = "chargers";
  else if (/كابل|كيبل|سلك|cable|type.?c/.test(text)) group = "cables";
  else if (/كفر|غطاء|جراب|case/.test(text)) group = "cases";
  else if (/إكسسوار|اكسسوار|إكسسوارات|اكسسوارات|accessor/.test(text)) group = "accessories";

  if (group) {
    const images = PRODUCT_IMAGE_GROUPS[group];
    const seed = Array.from(String(product.name || ""))
      .reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return "images/products/" + images[seed % images.length];
  }

  return safeImageURL(product.image_url);
}

function setAuthMessage(message) {
  if ($("authMessage")) $("authMessage").textContent = message;
}

if ($("year")) {
  $("year").textContent = new Date().getFullYear();
}

/* =========================================
   المنتجات
   ========================================= */

async function loadProducts() {
  const grid = $("productGrid");
  if (!grid) return;

  grid.innerHTML = "<p>جارٍ تحميل المنتجات...</p>";

  const { data, error } = await supabaseClient
    .from("products")
    .select("*")
    .eq("approval_status", "approved")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    grid.innerHTML = "<p>تعذر تحميل المنتجات. حاول تحديث الصفحة.</p>";
    return;
  }

  products = data || [];
  renderProducts();
}

function renderProducts() {
  const grid = $("productGrid");
  if (!grid) return;

  const search = $("searchInput")
    ? $("searchInput").value.trim().toLowerCase()
    : "";

  const activeCategory = document.querySelector(".category.active");
  const category = activeCategory
    ? activeCategory.dataset.category
    : "الكل";

  const filtered = products.filter((product) => {
    const text = [
      product.name,
      product.category,
      product.description
    ].join(" ").toLowerCase();

    return text.includes(search) &&
      (category === "الكل" || product.category === category);
  });

  if ($("resultCount")) {
    $("resultCount").textContent = `${filtered.length} منتج`;
  }

  if (!filtered.length) {
    grid.innerHTML = "";
    $("emptyState")?.classList.remove("hidden");
    return;
  }

  $("emptyState")?.classList.add("hidden");

  grid.innerHTML = filtered.map((product) => {
    const imageURL = getProductImage(product);

    const image = imageURL
      ? `<img src="${imageURL}" alt="${escapeHTML(product.name)}" loading="lazy">`
      : `<div class="product-placeholder">🛍️</div>`;

    return `
      <article class="product-card">
        <div class="product-image">${image}</div>
        <div class="product-info">
          <span class="muted">${escapeHTML(product.category)}</span>
          <h3>${escapeHTML(product.name)}</h3>
          <p>${escapeHTML(product.description || "")}</p>
          <strong>${formatPrice(product.price)}</strong>
          <button type="button"
            class="primary-button add-cart"
            data-product-id="${escapeHTML(product.id)}">
            أضف إلى السلة
          </button>
        </div>
      </article>
    `;
  }).join("");
}

if ($("searchForm")) {
  $("searchForm").addEventListener("submit", (event) => {
    event.preventDefault();
    renderProducts();
  });
}

if ($("searchInput")) {
  $("searchInput").addEventListener("input", renderProducts);
}

document.querySelectorAll(".category").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".category").forEach((item) => {
      item.classList.remove("active");
    });
    button.classList.add("active");
    renderProducts();
  });
});

/* =========================================
   السلة
   ========================================= */

function updateCartCount() {
  if ($("cartCount")) $("cartCount").textContent = cart.length;
}

if ($("productGrid")) {
  $("productGrid").addEventListener("click", (event) => {
    const button = event.target.closest(".add-cart");
    if (!button) return;

    const product = products.find(
      (item) => String(item.id) === String(button.dataset.productId)
    );

    if (!product) return;

    cart.push(product);
    updateCartCount();
    showToast("تمت إضافة المنتج إلى السلة");
  });
}

if ($("cartButton")) {
  $("cartButton").addEventListener("click", () => {
    if (!cart.length) {
      showToast("السلة فارغة حالياً");
      return;
    }

    const total = cart.reduce(
      (sum, item) => sum + Number(item.price || 0), 0
    );

    const details = cart.map((item, index) =>
      `${index + 1}. ${item.name} - ${formatPrice(item.price)}`
    ).join("\n");

    alert(
      `منتجات السلة:\n\n${details}\n\nالإجمالي: ${formatPrice(total)}\n\nإتمام الطلب والدفع غير مفعلين حالياً.`
    );
  });
}
/* =========================================
   الحساب وتسجيل الدخول
   ========================================= */

function updateAuthInterface(user) {
  const loggedIn = Boolean(user);

  if ($("authUser")) {
    $("authUser").textContent = loggedIn
      ? `تم تسجيل الدخول: ${user.email || ""}`
      : "لم يتم تسجيل الدخول";
  }

  $("loginButton")?.classList.toggle("hidden", loggedIn);
  $("signupButton")?.classList.toggle("hidden", loggedIn);
  $("logoutButton")?.classList.toggle("hidden", !loggedIn);

  if ($("authToggle")) {
    $("authToggle").textContent = loggedIn ? "حسابي" : "دخول / تسجيل";
  }
}

if ($("authToggle")) {
  $("authToggle").addEventListener("click", () => {
    $("authPanel")?.classList.toggle("hidden");
  });
}

if ($("loginButton")) {
  $("loginButton").addEventListener("click", async () => {
    const email = $("authEmail")?.value.trim();
    const password = $("authPassword")?.value;

    if (!email || !password) {
      setAuthMessage("أدخل البريد الإلكتروني وكلمة المرور.");
      return;
    }

    setAuthMessage("جارٍ تسجيل الدخول...");

    const { error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      setAuthMessage("تعذر تسجيل الدخول: " + error.message);
    } else {
      setAuthMessage("تم تسجيل الدخول بنجاح.");
    }
  });
}

if ($("signupButton")) {
  $("signupButton").addEventListener("click", async () => {
    const email = $("authEmail")?.value.trim();
    const password = $("authPassword")?.value;

    if (!email || !password) {
      setAuthMessage("أدخل البريد الإلكتروني وكلمة المرور.");
      return;
    }

    if (password.length < 6) {
      setAuthMessage("كلمة المرور يجب أن تكون 6 أحرف على الأقل.");
      return;
    }

    setAuthMessage("جارٍ إنشاء الحساب...");

    const { error } = await supabaseClient.auth.signUp({
      email,
      password
    });

    setAuthMessage(error
      ? "تعذر إنشاء الحساب: " + error.message
      : "تم إرسال طلب إنشاء الحساب. تحقق من بريدك الإلكتروني إذا طُلب منك ذلك."
    );
  });
}

if ($("logoutButton")) {
  $("logoutButton").addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      setAuthMessage("تعذر تسجيل الخروج: " + error.message);
    } else {
      setAuthMessage("تم تسجيل الخروج.");
    }
  });
}

/* =========================================
   صلاحيات المستخدم
   ========================================= */

async function loadUserRole(user) {
  currentUser = user;
  currentRole = null;
  updateAuthInterface(user);

  $("adminDashboard")?.classList.add("hidden");

  if (!user) return;

  const { data, error } = await supabaseClient
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Role error:", error);
    return;
  }

  currentRole = data?.role || null;

  if (currentRole === "admin") {
    $("adminDashboard")?.classList.remove("hidden");
    await loadAdminDashboard();
  }
}

/* =========================================
   التنقل في لوحة المدير
   ========================================= */

function showAdminTab(tabName) {
  if (currentRole !== "admin") return;

  const panels = {
    overview: "adminOverview",
    sellers: "adminSellersPanel",
    products: "adminProductsPanel",
    stores: "adminStoresPanel",
    addProduct: "adminAddProductPanel"
  };

  Object.entries(panels).forEach(([key, id]) => {
    $(id)?.classList.toggle("hidden", key !== tabName);
  });

  document.querySelectorAll("[data-admin-tab]").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.adminTab === tabName
    );
  });

  if (tabName === "addProduct") {
    loadApprovedSellerOptions();
  }
}

document.querySelectorAll("[data-admin-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    showAdminTab(button.dataset.adminTab);
  });
});

/* =========================================
   إحصائيات المدير
   ========================================= */

async function getCount(table, column, value) {
  const { count, error } = await supabaseClient
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq(column, value);

  if (error) {
    console.error(error);
    return null;
  }

  return count ?? 0;
}

async function loadAdminStats() {
  const [pendingSellers, pendingProducts, approvedStores] =
    await Promise.all([
      getCount("sellers", "status", "pending"),
      getCount("products", "approval_status", "pending"),
      getCount("sellers", "status", "approved")
    ]);

  if ($("statPendingSellers")) {
    $("statPendingSellers").textContent =
      pendingSellers === null ? "—" : pendingSellers;
  }

  if ($("statPendingProducts")) {
    $("statPendingProducts").textContent =
      pendingProducts === null ? "—" : pendingProducts;
  }

  if ($("statApprovedStores")) {
    $("statApprovedStores").textContent =
      approvedStores === null ? "—" : approvedStores;
  }
}

/* =========================================
   إدارة طلبات البائعين
   ========================================= */

async function loadPendingSellers() {
  const container = $("adminSellers");
  if (!container) return;

  container.textContent = "جارٍ تحميل طلبات البائعين...";

  const { data, error } = await supabaseClient
    .from("sellers")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    container.textContent = "تعذر تحميل طلبات البائعين.";
    return;
  }

  if (!data?.length) {
    container.innerHTML = "<p>لا توجد طلبات بائعين معلقة حالياً.</p>";
    return;
  }

  container.innerHTML = data.map((seller) => `
    <article class="admin-card">
      <h4>${escapeHTML(seller.store_name || "متجر بدون اسم")}</h4>
      <p>الاسم: ${escapeHTML(seller.full_name)}</p>
      <p>البريد: ${escapeHTML(seller.email)}</p>
      <p>الهاتف: ${escapeHTML(seller.phone)}</p>
      <div class="admin-card-actions">
        <button type="button" class="primary-button"
          data-review-seller="approved" data-id="${escapeHTML(seller.id)}">
          قبول
        </button>
        <button type="button" class="cart-button"
          data-review-seller="rejected" data-id="${escapeHTML(seller.id)}">
          رفض
        </button>
      </div>
    </article>
  `).join("");
}

async function reviewSeller(id, status) {
  if (currentRole !== "admin") return;
  if (!["approved", "rejected"].includes(status)) return;

  const { error } = await supabaseClient
    .from("sellers")
    .update({ status })
    .eq("id", id);

  if (error) {
    showToast("تعذر تحديث الطلب: " + error.message);
    return;
  }

  showToast(status === "approved" ? "تمت الموافقة على البائع" : "تم رفض الطلب");

  await loadPendingSellers();
  await loadAdminStats();
  }/* =========================================
   مراجعة المنتجات
   ========================================= */

async function loadPendingProducts() {
  const container = $("adminProducts");
  if (!container) return;

  container.textContent = "جارٍ تحميل المنتجات...";

  const { data, error } = await supabaseClient
    .from("products")
    .select("*")
    .eq("approval_status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    container.textContent = "تعذر تحميل المنتجات المعلقة.";
    return;
  }

  if (!data?.length) {
    container.innerHTML = "<p>لا توجد منتجات بانتظار الموافقة.</p>";
    return;
  }

  container.innerHTML = data.map((product) => {
    const imageURL = safeImageURL(product.image_url);

    return `
      <article class="admin-card">
        <h4>${escapeHTML(product.name)}</h4>
        <p>القسم: ${escapeHTML(product.category)}</p>
        <p>السعر: ${formatPrice(product.price)}</p>
        <p>الوصف: ${escapeHTML(product.description || "لا يوجد")}</p>
        ${imageURL ? `<img class="admin-product-image" src="${imageURL}" alt="">` : ""}
        <div class="admin-card-actions">
          <button type="button" class="primary-button"
            data-review-product="approved" data-id="${escapeHTML(product.id)}">
            قبول ونشر
          </button>
          <button type="button" class="cart-button"
            data-review-product="rejected" data-id="${escapeHTML(product.id)}">
            رفض
          </button>
        </div>
      </article>
    `;
  }).join("");
}

async function reviewProduct(id, status) {
  if (currentRole !== "admin") return;
  if (!["approved", "rejected"].includes(status)) return;

  const { error } = await supabaseClient
    .from("products")
    .update({
      approval_status: status,
      is_active: status === "approved",
      reviewed_at: new Date().toISOString()
    })
    .eq("id", id);

  if (error) {
    showToast("تعذر تحديث المنتج: " + error.message);
    return;
  }

  showToast(status === "approved" ? "تم نشر المنتج" : "تم رفض المنتج");

  await loadPendingProducts();
  await loadAdminStats();
  await loadProducts();
}

/* =========================================
   عرض المتاجر
   ========================================= */

async function loadAdminStores() {
  const container = $("adminStores");
  if (!container) return;

  container.textContent = "جارٍ تحميل المتاجر...";

  const { data, error } = await supabaseClient
    .from("sellers")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    container.textContent = "تعذر تحميل المتاجر.";
    return;
  }

  if (!data?.length) {
    container.innerHTML = "<p>لا توجد متاجر مسجلة حتى الآن.</p>";
    return;
  }

  container.innerHTML = data.map((seller) => `
    <article class="admin-card">
      <h4>${escapeHTML(seller.store_name || "متجر بدون اسم")}</h4>
      <p>صاحب المتجر: ${escapeHTML(seller.full_name)}</p>
      <p>البريد: ${escapeHTML(seller.email)}</p>
      <p>الهاتف: ${escapeHTML(seller.phone)}</p>
      <p>الحالة: ${escapeHTML(seller.status)}</p>
    </article>
  `).join("");
}

/* =========================================
   إضافة منتج من لوحة المدير
   ========================================= */

async function loadApprovedSellerOptions() {
  const select = $("newProductSeller");
  if (!select) return;

  select.innerHTML = '<option value="">جارٍ تحميل المتاجر...</option>';

  const { data, error } = await supabaseClient
    .from("sellers")
    .select("id, store_name, full_name")
    .eq("status", "approved")
    .order("store_name");

  if (error) {
    console.error("Seller options error:", error);
    select.innerHTML = '<option value="">تعذر تحميل المتاجر</option>';
    return;
  }

  if (!data?.length) {
    select.innerHTML = '<option value="">لا توجد متاجر معتمدة</option>';
    return;
  }

  select.innerHTML = '<option value="">اختر المتجر</option>' +
    data.map((seller) => `
      <option value="${escapeHTML(seller.id)}">
        ${escapeHTML(seller.store_name || seller.full_name)}
      </option>
    `).join("");
}

if ($("newProductForm")) {
  $("newProductForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    if (currentRole !== "admin") {
      $("newProductMessage").textContent = "هذه العملية متاحة للمدير فقط.";
      return;
    }

    const name = $("newProductName")?.value.trim();
    const category = $("newProductCategory")?.value;
    const price = Number($("newProductPrice")?.value);
    const description = $("newProductDescription")?.value.trim();
    const image = $("newProductImage")?.value.trim();
    const sellerId = $("newProductSeller")?.value;
    const condition = $("newProductCondition")?.value;
    const stock = Number($("newProductStock")?.value || 1);

    const message = $("newProductMessage");
    const submit = $("newProductSubmit");

    if (!name || !category || !sellerId || !condition ||
        !Number.isFinite(price) || price <= 0) {
      if (message) message.textContent = "يرجى تعبئة الحقول المطلوبة بشكل صحيح.";
      return;
    }

    if (submit) {
      submit.disabled = true;
      submit.textContent = "جارٍ إضافة المنتج...";
    }

    if (message) message.textContent = "";

    try {
      const { error } = await supabaseClient
        .from("products")
        .insert({
          name,
          category,
          description,
          price,
          image_url: image || null,
          seller_id: sellerId,
          condition,
          stock: Math.max(0, stock),
          is_active: true,
          approval_status: "approved",
          reviewed_at: new Date().toISOString()
        });

      if (error) throw error;

      if (message) message.textContent = "تمت إضافة المنتج بنجاح.";
      event.target.reset();

      await loadProducts();
      await loadAdminStats();

      showToast("تمت إضافة المنتج إلى سوقي");

    } catch (error) {
      console.error("Add product error:", error);

      if (message) {
        message.textContent = "تعذرت إضافة المنتج: " + error.message;
      }
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = "إضافة المنتج";
      }
    }
  });
}

/* =========================================
   لوحة المدير
   ========================================= */

async function loadAdminDashboard() {
  if (currentRole !== "admin") return;

  await Promise.all([
    loadAdminStats(),
    loadPendingSellers(),
    loadPendingProducts(),
    loadAdminStores()
  ]);
}

if ($("adminRefresh")) {
  $("adminRefresh").addEventListener("click", async () => {
    if (currentRole !== "admin") return;

    const button = $("adminRefresh");
    button.disabled = true;
    button.textContent = "جارٍ التحديث...";

    try {
      await loadAdminDashboard();
      showToast("تم تحديث بيانات لوحة الإدارة");
    } finally {
      button.disabled = false;
      button.textContent = "تحديث البيانات";
    }
  });
}

document.addEventListener("click", async (event) => {
  const sellerButton = event.target.closest("[data-review-seller]");
  const productButton = event.target.closest("[data-review-product]");

  if (sellerButton) {
    await reviewSeller(
      sellerButton.dataset.id,
      sellerButton.dataset.reviewSeller
    );
  }

  if (productButton) {
    await reviewProduct(
      productButton.dataset.id,
      productButton.dataset.reviewProduct
    );
  }
});

/* =========================================
   طلب فتح متجر
   ========================================= */

if ($("sellerButton")) {
  $("sellerButton").addEventListener("click", () => {
    if (!currentUser) {
      $("authPanel")?.classList.remove("hidden");
      setAuthMessage("سجّل الدخول أولاً لطلب فتح متجر.");
      $("authPanel")?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    $("sellerFormPanel")?.classList.toggle("hidden");
    $("sellerFormPanel")?.scrollIntoView({ behavior: "smooth" });
  });
}

if ($("sellerForm")) {
  $("sellerForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!currentUser) {
      if ($("sellerFormMessage")) {
        $("sellerFormMessage").textContent = "يجب تسجيل الدخول أولاً.";
      }
      return;
    }

    const fullName = $("sellerFullName")?.value.trim();
    const storeName = $("sellerStoreName")?.value.trim();
    const phone = $("sellerPhone")?.value.trim();
    const submit = $("sellerSubmit");
    const message = $("sellerFormMessage");

    if (!fullName || !storeName || !phone) {
      if (message) message.textContent = "يرجى ملء جميع الحقول.";
      return;
    }

    if (submit) {
      submit.disabled = true;
      submit.textContent = "جارٍ إرسال الطلب...";
    }

    try {
      const { error } = await supabaseClient
        .from("sellers")
        .insert({
          user_id: currentUser.id,
          full_name: fullName,
          email: currentUser.email,
          phone,
          store_name: storeName,
          status: "pending"
        });

      if (error) throw error;

      if (message) message.textContent = "تم إرسال طلب فتح المتجر بنجاح.";
      event.target.reset();
    } catch (error) {
      console.error("Seller request error:", error);
      if (message) message.textContent = "تعذر إرسال الطلب: " + error.message;
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = "إرسال طلب فتح المتجر";
      }
    }
  });
}

/* =========================================
   تشغيل الموقع
   ========================================= */

async function startApp() {
  await loadProducts();

  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error("Session error:", error);
    return;
  }

  await loadUserRole(data.session?.user || null);
}

supabaseClient.auth.onAuthStateChange((_event, session) => {
  queueMicrotask(() => {
    loadUserRole(session?.user || null);
  });
});

startApp().catch((error) => {
  console.error("App startup error:", error);
});

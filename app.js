
/* =========================================
   سوقي Souqi - التطبيق الرئيسي
   النسخة المنظفة والمحدثة
   ========================================= */

const SUPABASE_URL = "https://zddewidbalgqrrummdjn.supabase.co";
const SUPABASE_KEY = "sb_publishable_CPnDjQWD475d919MW1q6wQ_Kofi5pGv";

/* الاتصال بقاعدة البيانات */

if (!window.supabase) {
  alert("تعذر تحميل Supabase. تحقق من الإنترنت.");
  throw new Error("Supabase library not loaded");
}

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

/* المتغيرات الرئيسية */

let currentUser = null;
let currentRole = null;
let products = [];
let cart = [];

const $ = (id) => document.getElementById(id);

/* =========================================
   الأدوات المساعدة
   ========================================= */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

/* العملة السورية */

function formatPrice(price) {
  const amount = Number(price) || 0;

  return new Intl.NumberFormat("ar-SY", {
    maximumFractionDigits: 0
  }).format(amount) + " ل.س";
}

/* التحقق من رابط الصورة */

function safeImageURL(url) {
  try {
    const parsed = new URL(String(url || ""), window.location.href);

    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return escapeHTML(parsed.href);
    }
  } catch (error) {
    console.warn("Invalid image URL");
  }

  return "";
}

/* رسائل التنبيه */

function showToast(message) {
  const toast = $("toast");

  if (!toast) {
    alert(message);
    return;
  }

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

function setAuthMessage(message) {
  if ($("authMessage")) {
    $("authMessage").textContent = message;
  }
}

/* السنة */

if ($("year")) {
  $("year").textContent = new Date().getFullYear();
}

/* =========================================
   تحميل المنتجات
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
    console.error("Products error:", error);

    grid.innerHTML = "";

    if ($("emptyState")) {
      $("emptyState").classList.remove("hidden");
      $("emptyState").textContent =
        "تعذر تحميل المنتجات. حاول تحديث الصفحة.";
    }

    if ($("resultCount")) {
      $("resultCount").textContent = "";
    }

    return;
  }

  products = data || [];
  renderProducts();
}

/* =========================================
   عرض المنتجات والبحث
   ========================================= */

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

    const matchesSearch = text.includes(search);

    const matchesCategory =
      category === "الكل" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  if ($("resultCount")) {
    $("resultCount").textContent = `${filtered.length} منتج`;
  }

  if (filtered.length === 0) {
    grid.innerHTML = "";

    if ($("emptyState")) {
      $("emptyState").classList.remove("hidden");
    }

    return;
  }

  if ($("emptyState")) {
    $("emptyState").classList.add("hidden");
  }

  grid.innerHTML = filtered.map((product) => {
    const imageURL = safeImageURL(product.image_url);

    const image = imageURL
      ? `<img src="${imageURL}"
          alt="${escapeHTML(product.name)}"
          loading="lazy">`
      : `<div class="product-placeholder">🛍️</div>`;

    return `
      <article class="product-card">
        <div class="product-image">
          ${image}
        </div>

        <div class="product-info">
          <span class="muted">
            ${escapeHTML(product.category)}
          </span>

          <h3>${escapeHTML(product.name)}</h3>

          <p>${escapeHTML(product.description || "")}</p>

          <strong>${formatPrice(product.price)}</strong>

          <button
            type="button"
            class="primary-button add-cart"
            data-product-id="${escapeHTML(product.id)}">
            أضف إلى السلة
          </button>
        </div>
      </article>
    `;
  }).join("");
}

/* البحث */

if ($("searchForm")) {
  $("searchForm").addEventListener("submit", (event) => {
    event.preventDefault();
    renderProducts();
  });
}

if ($("searchInput")) {
  $("searchInput").addEventListener("input", renderProducts);
}

/* التصنيفات */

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
   سلة التسوق
   ========================================= */

function updateCartCount() {
  if ($("cartCount")) {
    $("cartCount").textContent = cart.length;
  }
}

if ($("productGrid")) {
  $("productGrid").addEventListener("click", (event) => {
    const button = event.target.closest(".add-cart");

    if (!button) return;

    const productId = button.dataset.productId;

    const product = products.find(
      (item) => String(item.id) === String(productId)
    );

    if (!product) return;

    cart.push(product);
    updateCartCount();

    showToast("تمت إضافة المنتج إلى السلة");
  });
}

if ($("cartButton")) {
  $("cartButton").addEventListener("click", () => {
    if (cart.length === 0) {
      showToast("السلة فارغة حالياً");
      return;
    }

    const total = cart.reduce(
      (sum, item) => sum + Number(item.price || 0),
      0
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
   تسجيل الدخول والحساب
   ========================================= */

function updateAuthInterface(user) {
  const loggedIn = Boolean(user);

  if ($("authUser")) {
    $("authUser").textContent = loggedIn
      ? `تم تسجيل الدخول: ${user.email || ""}`
      : "لم يتم تسجيل الدخول";
  }

  if ($("loginButton")) {
    $("loginButton").classList.toggle("hidden", loggedIn);
  }

  if ($("signupButton")) {
    $("signupButton").classList.toggle("hidden", loggedIn);
  }

  if ($("logoutButton")) {
    $("logoutButton").classList.toggle("hidden", !loggedIn);
  }

  if ($("authToggle")) {
    $("authToggle").textContent = loggedIn
      ? "حسابي"
      : "دخول / تسجيل";
  }
}

/* نافذة الحساب */

if ($("authToggle")) {
  $("authToggle").addEventListener("click", () => {
    $("authPanel")?.classList.toggle("hidden");
  });
}

/* تسجيل الدخول */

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
      return;
    }

    setAuthMessage("تم تسجيل الدخول بنجاح.");
  });
}

/* إنشاء حساب */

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

    if (error) {
      setAuthMessage("تعذر إنشاء الحساب: " + error.message);
      return;
    }

    setAuthMessage(
      "تم إرسال طلب إنشاء الحساب. تحقق من بريدك الإلكتروني إذا طُلب منك تأكيده."
    );
  });
}

/* تسجيل الخروج */

if ($("logoutButton")) {
  $("logoutButton").addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      setAuthMessage("تعذر تسجيل الخروج: " + error.message);
      return;
    }

    setAuthMessage("تم تسجيل الخروج.");
  });
}

/* =========================================
   صلاحيات المستخدم والمدير
   ========================================= */

async function loadUserRole(user) {
  currentUser = user;
  currentRole = null;

  updateAuthInterface(user);

  const dashboard = $("adminDashboard");

  if (dashboard) {
    dashboard.classList.add("hidden");
  }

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
    if (dashboard) {
      dashboard.classList.remove("hidden");
    }

    await loadAdminDashboard();
  }
}

/* =========================================
   التنقل داخل لوحة المدير
   ========================================= */

function showAdminTab(tabName) {
  if (currentRole !== "admin") return;

  const panels = {
    overview: "adminOverview",
    sellers: "adminSellersPanel",
    products: "adminProductsPanel",
    stores: "adminStoresPanel"
  };

  Object.entries(panels).forEach(([key, id]) => {
    const panel = $(id);

    if (panel) {
      panel.classList.toggle("hidden", key !== tabName);
    }
  });

  document.querySelectorAll("[data-admin-tab]").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.adminTab === tabName
    );
  });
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
    console.error(`Count error (${table}):`, error);
    return null;
  }

  return count ?? 0;
}

async function loadAdminStats() {
  const [
    pendingSellers,
    pendingProducts,
    approvedStores
  ] = await Promise.all([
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
   طلبات البائعين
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
    console.error("Sellers error:", error);

    container.textContent = "تعذر تحميل طلبات البائعين.";

    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML =
      "<p>لا توجد طلبات بائعين معلقة حالياً.</p>";

    return;
  }

  container.innerHTML = data.map((seller) => `
    <article class="admin-card">
      <h4>${escapeHTML(seller.store_name || "متجر بدون اسم")}</h4>

      <p>الاسم: ${escapeHTML(seller.full_name)}</p>
      <p>البريد: ${escapeHTML(seller.email)}</p>
      <p>الهاتف: ${escapeHTML(seller.phone)}</p>
      <p>الحالة: ${escapeHTML(seller.status)}</p>

      <div class="admin-card-actions">
        <button type="button"
          class="primary-button"
          data-review-seller="approved"
          data-id="${escapeHTML(seller.id)}">
          قبول
        </button>

        <button type="button"
          class="cart-button"
          data-review-seller="rejected"
          data-id="${escapeHTML(seller.id)}">
          رفض
        </button>
      </div>
    </article>
  `).join("");
}

/* مراجعة البائع */

async function reviewSeller(id, status) {
  if (currentRole !== "admin") return;

  if (!["approved", "rejected"].includes(status)) return;

  const { error } = await supabaseClient
    .from("sellers")
    .update({ status })
    .eq("id", id);

  if (error) {
    console.error("Review seller error:", error);
    showToast("تعذر تحديث الطلب: " + error.message);
    return;
  }

  showToast(
    status === "approved"
      ? "تمت الموافقة على البائع"
      : "تم رفض طلب البائع"
  );

  await loadPendingSellers();
  await loadAdminStats();
}

/* =========================================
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
    console.error("Pending products error:", error);

    container.textContent = "تعذر تحميل المنتجات المعلقة.";

    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML =
      "<p>لا توجد منتجات بانتظار الموافقة.</p>";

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

        ${imageURL
          ? `<img class="admin-product-image"
              src="${imageURL}"
              alt="${escapeHTML(product.name)}">`
          : ""}

        <div class="admin-card-actions">
          <button type="button"
            class="primary-button"
            data-review-product="approved"
            data-id="${escapeHTML(product.id)}">
            قبول ونشر
          </button>

          <button type="button"
            class="cart-button"
            data-review-product="rejected"
            data-id="${escapeHTML(product.id)}">
            رفض
          </button>
        </div>
      </article>
    `;
  }).join("");
}

/* قبول أو رفض المنتج */

async function reviewProduct(id, status) {
  if (currentRole !== "admin") return;

  if (!["approved", "rejected"].includes(status)) return;

  const updateData = {
    approval_status: status,
    is_active: status === "approved",
    reviewed_at: new Date().toISOString()
  };

  const { error } = await supabaseClient
    .from("products")
    .update(updateData)
    .eq("id", id);

  if (error) {
    console.error("Review product error:", error);

    showToast("تعذر تحديث المنتج: " + error.message);

    return;
  }

  showToast(
    status === "approved"
      ? "تمت الموافقة على المنتج ونشره"
      : "تم رفض المنتج"
  );

  await loadPendingProducts();
  await loadAdminStats();
  await loadProducts();
}

/* =========================================
   المتاجر المسجلة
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
    console.error("Stores error:", error);

    container.textContent = "تعذر تحميل المتاجر.";

    return;
  }

  if (!data || data.length === 0) {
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
   تحميل لوحة المدير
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

/* تحديث بيانات المدير */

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

/* أزرار قبول ورفض المدير */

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

      $("authPanel")?.scrollIntoView({
        behavior: "smooth"
      });

      return;
    }

    $("sellerFormPanel")?.classList.toggle("hidden");

    $("sellerFormPanel")?.scrollIntoView({
      behavior: "smooth"
    });
  });
}

/* إرسال طلب البائع */

if ($("sellerForm")) {
  $("sellerForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!currentUser) {
      if ($("sellerFormMessage")) {
        $("sellerFormMessage").textContent =
          "يجب تسجيل الدخول أولاً.";
      }

      return;
    }

    const fullName = $("sellerFullName")?.value.trim();
    const storeName = $("sellerStoreName")?.value.trim();
    const phone = $("sellerPhone")?.value.trim();

    const submitButton = $("sellerSubmit");
    const message = $("sellerFormMessage");

    if (!fullName
 || !storeName || !phone) {
      if (message) {
        message.textContent = "يرجى ملء جميع الحقول.";
      }
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "جارٍ إرسال الطلب...";
    }

    if (message) {
      message.textContent = "";
    }

    try {
      const { error } = await supabaseClient
        .from("sellers")
        .insert({
          user_id: currentUser.id,
          full_name: fullName,
          email: currentUser.email,
          phone: phone,
          store_name: storeName,
          status: "pending"
        });

      if (error) throw error;

      if (message) {
        message.textContent = "تم إرسال طلب فتح المتجر بنجاح.";
      }

      event.target.reset();

    } catch (error) {
      console.error("Seller request error:", error);

      if (message) {
        message.textContent = "تعذر إرسال الطلب: " + error.message;
      }

    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "إرسال طلب فتح المتجر";
      }
    }
  });
}

/* تشغيل الموقع */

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

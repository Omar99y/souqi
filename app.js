
// إعدادات الاتصال بمشروع سوقي
const SUPABASE_URL = "https://zddewidbalgqrrummdjn.supabase.co";
const SUPABASE_KEY = "sb_publishable_CPnDjQWD475d919MW1q6wQ_Kofi5pGv";

// إنشاء اتصال Supabase
const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// عناصر الصفحة
const grid = document.getElementById("productGrid");
const search = document.getElementById("searchInput");
const cartCount = document.getElementById("cartCount");
const resultCount = document.getElementById("resultCount");
const emptyState = document.getElementById("emptyState");

const authPanel = document.getElementById("authPanel");
const authToggle = document.getElementById("authToggle");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authMessage = document.getElementById("authMessage");
const authUser = document.getElementById("authUser");

const loginButton = document.getElementById("loginButton");
const signupButton = document.getElementById("signupButton");
const logoutButton = document.getElementById("logoutButton");

let products = [];
let cart = [];
let currentCategory = "الكل";
let currentUser = null;

// تنسيق السعر
function formatPrice(price) {
  return new Intl.NumberFormat("ar-SY").format(
    Number(price) || 0
  ) + " ل.س";
}

// عرض رسالة
function showMessage(message) {
  if (grid) {
    grid.textContent = message;
  }
}

// عرض المنتجات
function renderProducts() {
  if (!grid) return;

  const term = search
    ? search.value.trim().toLowerCase()
    : "";

  const filtered = products.filter(function(product) {
    const matchesSearch =
      String(product.name || "").toLowerCase().includes(term) ||
      String(product.category || "").toLowerCase().includes(term);

    const matchesCategory =
      currentCategory === "الكل" ||
      product.category === currentCategory;

    return matchesSearch && matchesCategory;
  });

  grid.replaceChildren();

  filtered.forEach(function(product) {
    const card = document.createElement("article");
    card.className = "product";

    const art = document.createElement("div");
    art.className = "product-art";

    if (product.image_url) {
      const img = document.createElement("img");
      img.src = product.image_url;
      img.alt = product.name || "صورة المنتج";
      img.loading = "lazy";
      art.appendChild(img);
    } else {
      art.textContent = "📦";
    }

    const info = document.createElement("div");
    info.className = "product-info";

    const category = document.createElement("span");
    category.className = "product-category";
    category.textContent = product.category || "منتجات";

    const name = document.createElement("h3");
    name.textContent = product.name || "منتج";

    const bottom = document.createElement("div");
    bottom.className = "product-bottom";

    const price = document.createElement("span");
    price.className = "price";
    price.textContent = formatPrice(product.price);

    const button = document.createElement("button");
    button.className = "add-button";
    button.textContent = "أضف للسلة";
    button.type = "button";

    button.addEventListener("click", function() {
      cart.push(product);

      if (cartCount) {
        cartCount.textContent = cart.length;
      }

      alert("تمت إضافة المنتج إلى السلة");
    });

    bottom.append(price, button);
    info.append(category, name, bottom);
    card.append(art, info);
    grid.appendChild(card);
  });

  if (resultCount) {
    resultCount.textContent = filtered.length + " منتجات";
  }

  if (emptyState) {
    emptyState.classList.toggle(
      "hidden",
      filtered.length > 0
    );
  }
}

// التحقق من دور المستخدم
async function loadUserRole(user) {
  const dashboard = document.getElementById("adminDashboard");

  if (!user) {
    if (dashboard) dashboard.classList.add("hidden");
    return;
  }

  try {
    const { data, error } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;

    if (data && data.role === "admin") {
      if (authUser) {
        authUser.textContent =
          "مرحباً بك، أنت المدير: " + user.email;
      }

      if (dashboard) {
        dashboard.classList.remove("hidden");
        loadAdminDashboard();
      }
    } else {
      if (dashboard) dashboard.classList.add("hidden");
    }

  } catch (error) {
    console.error("Souqi role error:", error);
    if (dashboard) dashboard.classList.add("hidden");
  }
}

// تحميل المنتجات المعتمدة فقط
async function loadProducts() {
  showMessage("جارٍ تحميل المنتجات المعتمدة...");

  try {
    const { data, error } = await supabaseClient
      .from("products")
      .select("id,name,category,description,price,condition,image_url,stock")
      .eq("approval_status", "approved")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    products = data || [];
    renderProducts();

  } catch (error) {
    console.error("Souqi products error:", error);
    showMessage("تعذر تحميل المنتجات. تحقق من الاتصال وصلاحيات قاعدة البيانات.");
  }
}

// فتح وإغلاق نافذة الحساب
if (authToggle && authPanel) {
  authToggle.addEventListener("click", function() {
    authPanel.classList.toggle("hidden");
  });
}

// إظهار رسائل الحساب
function setAuthMessage(message) {
  if (authMessage) {
    authMessage.textContent = message;
  }
}

// تحديث واجهة الحساب
function updateAuthUI(user) {
  currentUser = user || null;

  if (authToggle) {
    authToggle.textContent = currentUser
      ? "حسابي"
      : "دخول / تسجيل";
  }

  if (loginButton) {
    loginButton.classList.toggle("hidden", !!currentUser);
  }

  if (signupButton) {
    signupButton.classList.toggle("hidden", !!currentUser);
  }

  if (logoutButton) {
    logoutButton.classList.toggle("hidden", !currentUser);
  }

  if (authEmail) {
    authEmail.classList.toggle("hidden", !!currentUser);
  }

  if (authPassword) {
    authPassword.classList.toggle("hidden", !!currentUser);
  }

  if (authUser) {
    authUser.textContent = currentUser
      ? "تم تسجيل الدخول: " + currentUser.email
      : "أنت تتصفح سوقي كزائر.";
  }
}

// إنشاء حساب جديد
if (signupButton) {
  signupButton.addEventListener("click", async function() {
    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (!email || !password) {
      setAuthMessage("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
      return;
    }

    if (password.length < 6) {
      setAuthMessage("يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.");
      return;
    }

    signupButton.disabled = true;
    setAuthMessage("جارٍ إنشاء الحساب...");

    try {
      const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
          emailRedirectTo:
            window.location.origin + window.location.pathname
        }
      });

      if (error) throw error;

      if (data.session) {
        setAuthMessage("تم إنشاء الحساب وتسجيل الدخول بنجاح.");
      } else {
        setAuthMessage(
          "تم إنشاء الحساب. تحقق من بريدك الإلكتروني واضغط رابط التأكيد."
        );
      }

    } catch (error) {
      console.error("Souqi signup error:", error);

      setAuthMessage(
        error.message === "User already registered"
          ? "هذا البريد مسجل مسبقاً. حاول تسجيل الدخول."
          : "تعذر إنشاء الحساب: " + error.message
      );

    } finally {
      signupButton.disabled = false;
    }
  });
}

// تسجيل الدخول
if (loginButton) {
  loginButton.addEventListener("click", async function() {
    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (!email || !password) {
      setAuthMessage("أدخل البريد الإلكتروني وكلمة المرور أولاً.");
      return;
    }

    loginButton.disabled = true;
    setAuthMessage("جارٍ تسجيل الدخول...");

    try {
      const { error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
      });

      if (error) throw error;

      setAuthMessage("تم تسجيل الدخول بنجاح.");

    } catch (error) {
      console.error("Souqi login error:", error);

      setAuthMessage(
        error.message === "Invalid login credentials"
          ? "البريد الإلكتروني أو كلمة المرور غير صحيحة."
          : error.message === "Email not confirmed"
            ? "يرجى تأكيد بريدك الإلكتروني أولاً."
            : "تعذر تسجيل الدخول: " + error.message
      );

    } finally {
      loginButton.disabled = false;
    }
  });
}

// تسجيل الخروج
if (logoutButton) {
  logoutButton.addEventListener("click", async function() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      setAuthMessage("تعذر تسجيل الخروج: " + error.message);
      return;
    }

    setAuthMessage("تم تسجيل الخروج بنجاح.");
  });
}

// متابعة حالة تسجيل الدخول
supabaseClient.auth.onAuthStateChange(function(event, session) {
  const user = session ? session.user : null;

  updateAuthUI(user);

  if (user) {
    setTimeout(function() {
      loadUserRole(user);
    }, 0);
  } else {
    const dashboard = document.getElementById("adminDashboard");
    if (dashboard) dashboard.classList.add("hidden");
  }
});

// البحث
const searchForm = document.getElementById("searchForm");

if (search) {
  search.addEventListener("input", renderProducts);
}

if (searchForm) {
  searchForm.addEventListener("submit", function(event) {
    event.preventDefault();
    renderProducts();
  });
}

// الأقسام
const categories = document.getElementById("categories");

if (categories) {
  categories.addEventListener("click", function(event) {
    const button = event.target.closest("[data-category]");

    if (!button) return;

    currentCategory = button.dataset.category;

    categories.querySelectorAll(".category").forEach(function(item) {
      item.classList.toggle("active", item === button);
    });

    renderProducts();
  });
}

// السلة
const cartButton = document.getElementById("cartButton");

if (cartButton) {
  cartButton.addEventListener("click", function() {
    alert("عدد المنتجات في السلة: " + cart.length);
  });
}

// بدء البيع

const sellerButton = document.getElementById("sellerButton");
const sellerFormPanel = document.getElementById("sellerFormPanel");
const sellerForm = document.getElementById("sellerForm");
const sellerFormMessage = document.getElementById("sellerFormMessage");
const sellerSubmit = document.getElementById("sellerSubmit");

if (sellerButton) {
  sellerButton.addEventListener("click", function() {
    if (!currentUser) {
      if (authPanel) authPanel.classList.remove("hidden");
      setAuthMessage("سجّل الدخول أولاً للبدء بطلب فتح متجرك.");
      return;
    }

    if (sellerFormPanel) {
      sellerFormPanel.classList.remove("hidden");
      sellerFormPanel.scrollIntoView({ behavior: "smooth" });
    }
  });
}

if (sellerForm) {
  sellerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!currentUser) {
      sellerFormMessage.textContent = "سجّل الدخول أولاً.";
      return;
    }

    const fullName = document.getElementById("sellerFullName").value.trim();
    const storeName = document.getElementById("sellerStoreName").value.trim();
    const phone = document.getElementById("sellerPhone").value.trim();

    if (!fullName || !storeName || !phone) {
      sellerFormMessage.textContent = "يرجى تعبئة جميع الحقول.";
      return;
    }

    sellerSubmit.disabled = true;
    sellerFormMessage.textContent = "جارٍ إرسال طلبك...";

    try {
      const { data: existing, error: checkError } = await supabaseClient
        .from("sellers")
        .select("id,status")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existing) {
        sellerFormMessage.textContent =
          "لديك طلب سابق، وحالته: " + existing.status;
        return;
      }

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

      sellerFormMessage.textContent =
        "تم إرسال طلبك بنجاح! انتظر موافقة المدير.";

      sellerForm.reset();

    } catch (error) {
      console.error(error);
      sellerFormMessage.textContent =
        "تعذر إرسال الطلب: " + error.message;
    } finally {
      sellerSubmit.disabled = false;
    }
  });
}

  sellerButton.addEventListener("click", function() {
    if (!currentUser) {
      if (authPanel) authPanel.classList.remove("hidden");
      setAuthMessage("سجّل الدخول أولاً للبدء بطلب فتح متجرك.");
      return;
    }

    alert("تم تسجيل دخولك. سنجهز الآن نموذج طلب فتح المتجر.");
  });
}

// السنة الحالية
const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}

// تحميل بيانات لوحة المدير
async function loadAdminDashboard() {
  await loadPendingSellers();
  await loadPendingProducts();
}

// عرض طلبات البائعين
async function loadPendingSellers() {
  const area = document.getElementById("adminSellers");
  if (!area) return;

  area.textContent = "جارٍ تحميل الطلبات...";

  const { data, error } = await supabaseClient
    .from("sellers")
    .select("id,full_name,email,phone,store_name,status")
    .eq("status", "pending");

  if (error) {
    area.textContent = "تعذر تحميل طلبات البائعين.";
    console.error(error);
    return;
  }

  area.replaceChildren();

  if (!data || data.length === 0) {
    area.textContent = "لا توجد طلبات بائعين حالياً.";
    return;
  }

  data.forEach(function(seller) {
    const card = document.createElement("div");
    card.className = "product";

    const name = document.createElement("h3");
    name.textContent = seller.store_name || seller.full_name || "متجر جديد";

    const details = document.createElement("p");
    details.textContent =
      "الاسم: " + (seller.full_name || "غير محدد") +
      " — البريد: " + (seller.email || "غير محدد") +
      " — الهاتف: " + (seller.phone || "غير محدد");

    const approve = document.createElement("button");
    approve.className = "add-button";
    approve.textContent = "قبول البائع";
    approve.onclick = function() {
      reviewSeller(seller.id, "approved");
    };

    const reject = document.createElement("button");
    reject.className = "add-button";
    reject.textContent = "رفض الطلب";
    reject.onclick = function() {
      reviewSeller(seller.id, "rejected");
    };

    card.append(name, details, approve, reject);
    area.appendChild(card);
  });
}

// قبول أو رفض البائع
async function reviewSeller(id, status) {
  const confirmed = confirm(
    status === "approved"
      ? "هل تريد قبول هذا البائع؟"
      : "هل تريد رفض طلب هذا البائع؟"
  );

  if (!confirmed) return;

  const { error } = await supabaseClient
    .from("sellers")
    .update({ status: status })
    .eq("id", id);

  if (error) {
    alert("تعذر تحديث الطلب. " + error.message);
    return;
  }

  alert("تم تحديث طلب البائع.");
  loadPendingSellers();
}

// عرض المنتجات التي تنتظر الموافقة
async function loadPendingProducts() {
  const area = document.getElementById("adminProducts");
  if (!area) return;

  area.textContent = "جارٍ تحميل المنتجات...";

  const { data, error } = await supabaseClient
    .from("products")
    .select("id,name,category,price,description")
    .eq("approval_status", "pending");

  if (error) {
    area.textContent = "تعذر تحميل المنتجات.";
    console.error(error);
    return;
  }

  area.replaceChildren();

  if (!data || data.length === 0) {
    area.textContent = "لا توجد منتجات بانتظار الموافقة.";
    return;
  }

  data.forEach(function(product) {
    const card = document.createElement("div");
    card.className = "product";

    const name = document.createElement("h3");
    name.textContent = product.name || "منتج جديد";

    const details = document.createElement("p");
    details.textContent =
      "القسم: " + (product.category || "غير محدد") +
      " — السعر: " + formatPrice(product.price);

    const approve = document.createElement("button");
    approve.className = "add-button";
    approve.textContent = "الموافقة على المنتج";
    approve.onclick = function() {
      reviewProduct(product.id, "approved");
    };

    const reject = document.createElement("button");
    reject.className = "add-button";
    reject.textContent = "رفض المنتج";
    reject.onclick = function() {
      reviewProduct(product.id, "rejected");
    };

    card.append(name, details, approve, reject);
    area.appendChild(card);
  });
}

// قبول أو رفض المنتج
async function reviewProduct(id, status) {
  const confirmed = confirm(
    status === "approved"
      ? "هل تريد نشر هذا المنتج؟"
      : "هل تريد رفض هذا المنتج؟"
  );

  if (!confirmed) return;

  const { error } = await supabaseClient
    .from("products")
    .update({
      approval_status: status,
      reviewed_at: new Date().toISOString()
    })
    .eq("id", id);

  if (error) {
    alert("تعذر تحديث المنتج. " + error.message);
    return;
  }

  alert("تم تحديث حالة المنتج.");
  loadPendingProducts();
}

// بدء تحميل المنتجات
loadProducts();
// فحص إضافي لصلاحية المدير
(async function() {
  const dashboard = document.getElementById("adminDashboard");

  const { data: sessionData, error: sessionError } =
    await supabaseClient.auth.getSession();

  if (sessionError) {
    authUser.textContent = "خطأ في الجلسة: " + sessionError.message;
    return;
  }

  const user = sessionData.session?.user;

  if (!user) {
    authUser.textContent = "لم يتم العثور على جلسة تسجيل الدخول.";
    return;
  }

  const { data, error } = await supabaseClient
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    authUser.textContent = "خطأ قراءة صلاحية المدير: " + error.message;
    return;
  }

  if (data && data.role === "admin") {
    dashboard.classList.remove("hidden");
    authUser.textContent = "مرحباً بك، أنت مدير سوقي.";
    await loadAdminDashboard();
  } else {
    authUser.textContent = "لم يتم العثور على صلاحية المدير.";
  }
})();


// إعدادات الاتصال بمشروع سوقي
const SUPABASE_URL = "https://zddewidbalgqrrummdjn.supabase.co";
const SUPABASE_KEY = "sb_publishable_CPnDjQWD475d919MW1q6wQ_Kofi5pGv";

const grid = document.getElementById("productGrid");
const search = document.getElementById("searchInput");
const cartCount = document.getElementById("cartCount");
const resultCount = document.getElementById("resultCount");
const emptyState = document.getElementById("emptyState");

let products = [];
let cart = [];

function formatPrice(price) {
  return new Intl.NumberFormat("ar-SY").format(Number(price) || 0) + " ل.س";
}

function showMessage(message) {
  if (grid) {
    grid.textContent = message;
  }
}

function renderProducts() {
  if (!grid) return;

  const term = search ? search.value.trim().toLowerCase() : "";

  const filtered = products.filter(function(product) {
    return String(product.name || "").toLowerCase().includes(term) ||
      String(product.category || "").toLowerCase().includes(term);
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
    emptyState.classList.toggle("hidden", filtered.length > 0);
  }
}

async function loadProducts() {
  showMessage("جارٍ تحميل المنتجات المعتمدة...");

  const url = SUPABASE_URL +
    "/rest/v1/products?select=id,name,category,description,price,condition,image_url,stock" +
    "&approval_status=eq.approved&is_active=eq.true&order=created_at.desc";

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "apikey": SUPABASE_KEY
      }
    });

    if (!response.ok) {
      throw new Error("خطأ في الاتصال: " + response.status);
    }

    products = await response.json();

    if (!Array.isArray(products)) {
      throw new Error("البيانات المستلمة غير صحيحة");
    }

    renderProducts();

  } catch (error) {
    console.error("Souqi error:", error);
    showMessage("تعذر تحميل المنتجات. تحقق من الاتصال وصلاحيات قاعدة البيانات.");
  }
}

if (search) {
  search.addEventListener("input", renderProducts);
}

const cartButton = document.getElementById("cartButton");

if (cartButton) {
  cartButton.addEventListener("click", function() {
    alert("عدد المنتجات في السلة: " + cart.length);
  });
}

const sellerButton = document.getElementById("sellerButton");

if (sellerButton) {
  sellerButton.addEventListener("click", function() {
    alert("سيتم تفعيل تسجيل البائعين بعد تجهيز نظام الحسابات.");
  });
}

const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}

loadProducts();

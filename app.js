
const products = [
  {id: 1, name: "غطاء هاتف", category: "إكسسوارات الهواتف", price: 25000, icon: "📱"},
  {id: 2, name: "سماعات بلوتوث", category: "إكسسوارات الهواتف", price: 85000, icon: "🎧"},
  {id: 3, name: "شاحن سريع", category: "إكسسوارات الهواتف", price: 45000, icon: "🔌"},
  {id: 4, name: "كابل شحن", category: "إكسسوارات الهواتف", price: 18000, icon: "🔋"},
  {id: 5, name: "شحن PUBG Mobile", category: "شحن الألعاب", price: 50000, icon: "🎮"},
  {id: 6, name: "شحن Free Fire", category: "شحن الألعاب", price: 40000, icon: "🔥"},
  {id: 7, name: "شحن Roblox", category: "شحن الألعاب", price: 60000, icon: "🧱"},
  {id: 8, name: "اشتراك تطبيق", category: "البرامج والتطبيقات", price: 75000, icon: "📲"},
  {id: 9, name: "برنامج حماية", category: "البرامج والتطبيقات", price: 90000, icon: "🛡️"},
  {id: 10, name: "بطاقة هدايا رقمية", category: "بطاقات الهدايا", price: 50000, icon: "🎁"},
  {id: 11, name: "بطاقة Google Play", category: "بطاقات الهدايا", price: 70000, icon: "🎟️"}
];

const grid = document.getElementById("productGrid");
const search = document.getElementById("searchInput");
let cart = [];

function formatPrice(price) {
  return new Intl.NumberFormat("ar-SY").format(price) + " ل.س";
}

function renderProducts() {
  if (!grid || !search) return;

  const term = search.value.trim().toLowerCase();

  const filtered = products.filter(function(p) {
    return p.name.toLowerCase().includes(term) ||
      p.category.toLowerCase().includes(term);
  });

  grid.innerHTML = "";

  filtered.forEach(function(p) {
    const card = document.createElement("article");
    card.className = "product";

    card.innerHTML = `
      <div class="product-art">${p.icon}</div>
      <div class="product-info">
        <span class="product-category">${p.category}</span>
        <h3>${p.name}</h3>
        <div class="product-bottom">
          <span class="price">${formatPrice(p.price)}</span>
          <button class="add-button" data-id="${p.id}">أضف للسلة</button>
        </div>
      </div>
    `;

    grid.appendChild(card);
  });

  const count = document.getElementById("resultCount");
  if (count) count.textContent = filtered.length + " منتجات";

  const empty = document.getElementById("emptyState");
  if (empty) empty.classList.toggle("hidden", filtered.length > 0);
}

if (search) {
  search.addEventListener("input", renderProducts);
}

if (grid) {
  grid.addEventListener("click", function(event) {
    const button = event.target.closest("[data-id]");
    if (!button) return;

    const product = products.find(function(p) {
      return p.id === Number(button.dataset.id);
    });

    if (!product) return;

    cart.push(product);

    const count = document.getElementById("cartCount");
    if (count) count.textContent = cart.length;

    alert("تمت إضافة المنتج إلى السلة");
  });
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
    alert("سيتم تفعيل تسجيل البائعين ومراجعة المنتجات لاحقاً.");
  });
}

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

renderProducts();

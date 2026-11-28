
const products = [
  {id:1,name:"سماعات لاسلكية",category:"إلكترونيات",price:18,icon:"🎧"},
  {id:2,name:"شاحن سريع",category:"إلكترونيات",price:12,icon:"🔌"},
  {id:3,name:"كابل شحن",category:"إلكترونيات",price:6,icon:"🔋"},
  {id:4,name:"غطاء هاتف",category:"إلكترونيات",price:8,icon:"📱"},
  {id:5,name:"ساعة ذكية",category:"إلكترونيات",price:29,icon:"⌚"},
  {id:6,name:"حامل هاتف",category:"إلكترونيات",price:9,icon:"📲"}
];

const grid = document.getElementById("productGrid");
const search = document.getElementById("searchInput");
let cart = [];

function renderProducts() {
  const term = search.value.trim().toLowerCase();
  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(term) ||
    p.category.toLowerCase().includes(term)
  );

  grid.innerHTML = "";

  filtered.forEach(p => {
    const card = document.createElement("article");
    card.className = "product";
    card.innerHTML = `
      <div class="product-art">${p.icon}</div>
      <div class="product-info">
        <span class="product-category">${p.category}</span>
        <h3>${p.name}</h3>
        <div class="product-bottom">
          <span class="price">${p.price} €</span>
          <button class="add-button" data-id="${p.id}">أضف للسلة</button>
        </div>
      </div>`;
    grid.appendChild(card);
  });

  document.getElementById("resultCount").textContent =
    filtered.length + " منتجات";
  document.getElementById("emptyState").classList.toggle(
    "hidden", filtered.length > 0
  );
}

search.addEventListener("input", renderProducts);

grid.addEventListener("click", function(event) {
  const button = event.target.closest("[data-id]");
  if (!button) return;

  const product = products.find(p => p.id === Number(button.dataset.id));
  cart.push(product);

  document.getElementById("cartCount").textContent = cart.length;
  alert("تمت إضافة المنتج إلى السلة");
});

document.getElementById("cartButton").addEventListener("click", function() {
  alert("عدد المنتجات في السلة: " + cart.length);
});

document.getElementById("sellerButton").addEventListener("click", function() {
  const name = prompt("اكتب اسم المنتج:");
  if (!name) return;

  const price = Number(prompt("اكتب السعر باليورو:"));
  if (!price || price <= 0) {
    alert("السعر غير صحيح");
    return;
  }

  alert("تم استلام المنتج تجريبياً. يجب ربط المراجعة بقاعدة البيانات قبل نشره.");
});

document.getElementById("year").textContent = new Date().getFullYear();

renderProducts();


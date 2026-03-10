/* ===================== 1. CONFIGURATION & GLOBAL VARIABLES ===================== */
if (typeof window.API_CONFIG_LOADED === 'undefined') {
    window.BASE_URL = "https://el-handasia.runasp.net";
    window.API_URL = window.BASE_URL + "/api/Home/GetHomePageData";
    window.FALLBACK_IMAGE = "img/laptop.jpg";
    window.API_CONFIG_LOADED = true;
}

let allProductsData = [];
let cartAlertShown = false;

/* ===================== 2. HELPER FUNCTIONS ===================== */
function isUserLoggedIn() {
    return !!(localStorage.getItem("token") || localStorage.getItem("userToken"));
}

function fixImage(path) {
    if (!path) return window.FALLBACK_IMAGE;
    if (path.startsWith("http")) return path;
    return `${window.BASE_URL}/${path.replace(/\\/g, "/").replace(/^\/+/, "")}`;
}

/* ===================== 3. BADGE UPDATES (CART & WISHLIST) ===================== */
function updateCartBadge() {
    const cart = JSON.parse(localStorage.getItem("shopping_cart")) || [];
    const token = localStorage.getItem('userToken') || localStorage.getItem('token');
    
    let userRole = "";
    if (token) {
        try {
            const payload = JSON.parse(window.atob(token.split('.')[1]));
            userRole = payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] || payload.role;
        } catch (e) { console.error("Token error:", e); }
    }

    const totalCount = cart.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
    const isMobile = window.innerWidth <= 768;
    const mobileCartWrapper = document.querySelector('.mobile-search-icon');  // adjust selector if needed
    const desktopBadge = document.getElementById('cart-count');
    const mobileBadge = document.getElementById('cart-count-mobile');

    if (userRole === "Admin") {
        if (isMobile && mobileCartWrapper) {
            mobileCartWrapper.style.setProperty('display', 'none', 'important');
        }
        if (!isMobile && desktopBadge) {
            updateBadgeUI(desktopBadge, totalCount);
        }
    } else {
        if (mobileCartWrapper) {
            mobileCartWrapper.style.display = isMobile ? "block" : "none";
        }
        if (desktopBadge) updateBadgeUI(desktopBadge, totalCount);
        if (mobileBadge) updateBadgeUI(mobileBadge, totalCount);
    }
}

function updateBadgeUI(badge, count) {
    if (count > 0) {
        badge.textContent = count;
        badge.style.display = "flex";
        badge.style.visibility = "visible";
    } else {
        badge.style.display = "none";
    }
}

function updateWishlistBadge() {
    const wishlistBadge = document.getElementById("wishlist-count");
    const wishlistLink = document.getElementById("wishlist-link");
    if (!wishlistBadge) return;

    let favCount = 0;
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("fav-") && localStorage.getItem(key) === "true") {
            favCount++;
        }
    }

    const token = localStorage.getItem('userToken') || localStorage.getItem('token');
    let isUser = false;
    if (token) {
        try {
            const payload = JSON.parse(window.atob(token.split('.')[1]));
            const userRole = payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] || payload.role;
            if (userRole === "User") isUser = true;
        } catch (e) { console.error("Token error:", e); }
    }

    if (isUser) {
        if (wishlistLink) wishlistLink.style.setProperty('display', 'flex', 'important');
        if (favCount > 0) {
            wishlistBadge.textContent = favCount;
            wishlistBadge.style.setProperty('display', 'flex', 'important');
            wishlistBadge.style.visibility = "visible";
        } else {
            wishlistBadge.style.display = "none";
        }
    } else {
        if (wishlistLink) wishlistLink.style.display = "none";
    }
}

/* ===================== 4. UI UPDATE FOR HEARTS (after sync) ===================== */
function updateHeartsUI() {
    document.querySelectorAll('.fav').forEach(btn => {
        const productId = btn.dataset.id;
        const icon = btn.querySelector('i');
        const isFav = localStorage.getItem("fav-" + productId) === "true";
        if (isFav) {
            icon.classList.remove('fa-regular');
            icon.classList.add('fa-solid');
            icon.style.color = 'red';
        } else {
            icon.classList.remove('fa-solid');
            icon.classList.add('fa-regular');
            icon.style.color = '';
        }
    });
}

/* ===================== 5. MAIN NAVIGATION & ACTIVE LINKS ===================== */
function setupNavLinks() {
    const links = document.querySelectorAll(".nav-item");
    links.forEach(link => {
        link.addEventListener("mouseenter", function () {
            links.forEach(l => l.classList.remove("active"));
        });
        link.addEventListener("click", function () {
            links.forEach(l => l.classList.remove("active"));
            this.classList.add("active");
        });
    });
}

/* ===================== 6. USER ROLE BASED UI (ADMIN/USER) ===================== */
function applyRoleBasedUI() {
    const token = localStorage.getItem('userToken') || localStorage.getItem('token');
    const adminLink = document.getElementById('admin-dash-link');
    const accountIcon = document.getElementById('userAccountIcon');
    const wishlistLink = document.getElementById('wishlist-link');

    if (token) {
        try {
            const payload = JSON.parse(window.atob(token.split('.')[1]));
            const userRole = payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] || payload.role;

            if (userRole === "Admin") {
                if (adminLink) adminLink.style.setProperty('display', 'flex', 'important');
                if (accountIcon) accountIcon.style.display = 'none';
                if (wishlistLink) wishlistLink.style.display = 'none';
            } else if (userRole === "User") {
                if (accountIcon) accountIcon.style.setProperty('display', 'flex', 'important');
                if (wishlistLink) wishlistLink.style.setProperty('display', 'flex', 'important');
                if (adminLink) adminLink.style.display = 'none';
                updateWishlistBadge();   // show badge immediately
            }
        } catch (e) {
            console.error("Token error", e);
        }
    } else {
        if (wishlistLink) wishlistLink.style.display = 'none';
    }
}

/* ===================== 7. FLOATING HEADER & SCROLL (with IntersectionObserver) ===================== */
function setupFloatingHeader() {
    const getStartedBtn = document.querySelector('.get-started');
    const header = document.querySelector('.elhandasia-header');
    const navbar = document.querySelector('.navbar');
    const target = document.querySelector('.section3');

    if (!navbar || !target) {
        console.warn('Missing required elements: .navbar or .section3');
        return;
    }

    const NAV_HIDDEN_TOP = '-90px';
    const NAV_VISIBLE_TOP = '0';

    if (!navbar.style.top) {
        navbar.style.top = NAV_HIDDEN_TOP;
        navbar.style.transition = 'top 0.25s ease';
    }

    function showFloatingHeader() {
        if (!header) return;
        if (!header.classList.contains('visible')) {
            header.classList.add('visible');
            setTimeout(() => {
                const h = header.offsetHeight || 0;
                document.documentElement.style.setProperty('--elheader-height', h + 'px');
                document.body.classList.add('header-shown');
            }, 50);
        }
        if (navbar) navbar.style.top = NAV_HIDDEN_TOP;
    }

    function hideFloatingHeader() {
        if (!header) return;
        if (header.classList.contains('visible')) {
            header.classList.remove('visible');
            setTimeout(() => {
                document.body.classList.remove('header-shown');
                document.documentElement.style.setProperty('--elheader-height', '0px');
            }, 220);
        }
        if (navbar) navbar.style.top = NAV_VISIBLE_TOP;
    }

    const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            navbar.style.top = entry.isIntersecting ? NAV_VISIBLE_TOP : NAV_HIDDEN_TOP;
        });
    }, { threshold: 0.04, rootMargin: '0px 0px -8% 0px' });
    io.observe(target);

    if (getStartedBtn) {
        getStartedBtn.addEventListener('click', function (e) {
            e.preventDefault();
            if (header && !header.classList.contains('visible')) header.classList.add('visible');
            const targetTop = target.getBoundingClientRect().top + window.scrollY;
            window.scrollTo({ top: targetTop - (header?.offsetHeight || 0), behavior: 'smooth' });
        });
    }

    function onScrollCheck() {
        if (!header || !navbar || !target) return;
        const scrollY = window.scrollY;
        const targetTop = target.getBoundingClientRect().top + window.scrollY;
        if (scrollY + header.offsetHeight + 10 >= targetTop) showFloatingHeader();
        else hideFloatingHeader();
    }

    window.addEventListener('scroll', onScrollCheck, { passive: true });
}

/* ===================== 8. MOBILE MENUS (Hamburger & Categories) ===================== */
function setupMobileMenus() {
    const hamburger = document.getElementById('hamburger');
    const mobileNavLinks = document.getElementById('nav-links');
    const menuIcon = document.querySelector('.mobile-menu-icon');
    const categories = document.querySelector('.mobile-categories');

    if (hamburger && mobileNavLinks) {
        hamburger.addEventListener('click', (e) => {
            e.stopPropagation();
            mobileNavLinks.classList.toggle('show');
        });
    }

    if (menuIcon && categories) {
        menuIcon.addEventListener('click', (e) => {
            e.stopPropagation();
            categories.classList.toggle('show');
        });
    }

    // Close menus when clicking outside
    document.addEventListener('click', (e) => {
        if (mobileNavLinks && !mobileNavLinks.contains(e.target) && !hamburger?.contains(e.target)) {
            mobileNavLinks.classList.remove('show');
        }
        if (categories && !categories.contains(e.target) && !menuIcon?.contains(e.target)) {
            categories.classList.remove('show');
        }
    });

    // Category clicks in mobile menu scroll to section
    document.querySelectorAll('#mobile-categories li').forEach(item => {
        item.style.cursor = "pointer";
        item.addEventListener('click', function() {
            const selectedId = this.getAttribute('data-id');
            let targetSection = null;
            if (selectedId === "5") {
                targetSection = document.getElementById('slider') || document.querySelector('.section2');
            } else {
                targetSection = document.querySelector(`.containers[data-id="${selectedId}"], .containers[data-category-id="${selectedId}"]`);
            }
            if (targetSection) {
                const headerOffset = 100;
                const elementPosition = targetSection.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
                // close menus
                if (mobileNavLinks) mobileNavLinks.classList.remove('show');
                const sidebar = document.querySelector('.sidebar');
                if (sidebar) sidebar.classList.remove('show');
            }
        });
    });
}

/* ===================== 9. LOAD HOME PAGE DATA ===================== */
async function loadHome() {
    try {
        const response = await fetch(window.API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                categoryIds: [1, 2, 3, 4, 5],
                productsPerSection: 30
            })
        });

        const data = await response.json();
        allProductsData = data.productSections.flatMap(section => section.products);

        setupSearch();
        fillProductSections(data.productSections);
        fillRecommendedSlider(data.productSections);
        fillBanners(data.banners);
        fillTrustedUsers(data.storeStats);
        setupHearts();          // initialize heart buttons
        syncFavorites();        // sync with server after loading
    } catch (error) {
        console.error("API ERROR:", error);
    }
}

/* ===================== 10. UI FILLERS ===================== */
function fillProductSections(sections) {
    if (!Array.isArray(sections)) return;

    document.querySelectorAll(".containers").forEach(container => {
        const categoryId = container.dataset.id || container.dataset.categoryId;
        if (!categoryId) return;

        const section = sections.find(s => s.categoryId == categoryId);
        const grid = container.querySelector(".grid2");
        if (!grid) return;

        if (!section || !section.products?.length) {
            grid.innerHTML = "<p>No products available</p>";
        } else {
            const titleElement = container.querySelector("h1");
            if (titleElement && section.categoryName) {
                const iconUrl = fixImage(section.categoryImageUrl);
                titleElement.style.display = "flex";
                titleElement.style.alignItems = "center";
                titleElement.style.justifyContent = "space-between";
                titleElement.style.backgroundColor = "#ff6b00";
                titleElement.style.padding = "5px 15px";
                titleElement.style.color = "white";
                titleElement.style.fontSize = "20px";
                titleElement.style.borderRadius = "4px";
                titleElement.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <img src="${iconUrl}" style="width: 25px; height: 25px; object-fit: contain;" onerror="this.src='img/laptop-icon.png'"> 
                        <span>${section.categoryName}</span>
                    </div>
                    <a href="category.html?type=${section.categoryName}" style="color: white; text-decoration: none; font-size: 14px; font-weight: normal;">Show More →</a>
                `;
            }
            const limitedProducts = section.products.slice(0, 8);
            grid.innerHTML = limitedProducts.map(createCard).join("");
        }
    });
}

function fillTrustedUsers(stats) {
    if (!stats) return;
    const num = document.querySelector(".trusted-plus");
    if (num) num.textContent = `+${stats.trustedUsers || 0}`;
    const u = document.getElementById("stat-users");
    const o = document.getElementById("stat-orders");
    const p = document.getElementById("stat-products");
    if (u) u.textContent = `+${(stats.trustedUsers || 0).toLocaleString()}`;
    if (o) o.textContent = `+${(stats.totalOrders || 0).toLocaleString()}`;
    if (p) p.textContent = (stats.totalProducts || 0).toLocaleString();
}

function fillBanners(banners) {
    if (!banners || banners.length === 0) return;
    document.querySelectorAll('img[data-banner]').forEach(img => {
        const index = parseInt(img.dataset.banner);
        if (banners[index]) {
            img.src = fixImage(banners[index].imageUrl);
        } else {
            img.src = window.FALLBACK_IMAGE;
        }
    });
}

function fillRecommendedSlider(sections) {
    const slider = document.getElementById("slider");
    if (!slider || !sections) return;

    const products = sections.flatMap(s => s.products).slice(0, 8);
    slider.innerHTML = "";

    for (let i = 0; i < products.length; i += 4) {
        const group = document.createElement("div");
        group.className = "slide-group";
        group.innerHTML = products.slice(i, i + 4).map(createCard).join("");
        slider.appendChild(group);
    }

    let index = 0;
    const next = document.getElementById("nextBtn");
    const prev = document.getElementById("prevBtn");
    if (next) next.onclick = () => {
        if (index < slider.children.length - 1) {
            index++;
            slider.style.transform = `translateX(-${index * 100}%)`;
        }
    };
    if (prev) prev.onclick = () => {
        if (index > 0) {
            index--;
            slider.style.transform = `translateX(-${index * 100}%)`;
        }
    };
}

function createCard(product) {
    const isFav = localStorage.getItem("fav-" + product.id) === "true";
    const imageUrl = fixImage(product.mainImageUrl);
    const mySection = "cat-" + product.categoryId;
    const hasDiscount = product.price && product.displayPrice < product.price;
    const ratingValue = product.rating || 5.0;

    let cart = JSON.parse(localStorage.getItem("shopping_cart")) || [];
    const isAdded = cart.some(item => item.id == product.id);

    return `
    <div class="card">
        <div class="img-wrap">
            <a href="product-details.html?id=${product.id}&section=${mySection}">
                <img src="${imageUrl}" loading="lazy" onerror="this.src='${window.FALLBACK_IMAGE}'">
            </a>
            ${hasDiscount ? `<span class="discount-badge" style="position:absolute; top:10px; left:10px; background:red; color:white; padding:2px 8px; border-radius:4px; font-size:12px; font-weight:bold; z-index:2;">SALE</span>` : ''}
            <button class="fav" data-id="${product.id}">
                <i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart" style="${isFav ? 'color:red' : ''}"></i>
            </button>
        </div>
        <div class="card-body">
            <a href="product-details.html?id=${product.id}&section=${mySection}" style="text-decoration:none; color:inherit;">
                <div class="title" style="font-weight:600; margin-bottom:5px; height: 40px; overflow: hidden; font-size: 16px;">${product.name}</div>
            </a>
            <div class="rating">
                <span style="color: #FF6B00; font-size: 16px; font-weight: bold; ">${product.state}</span>
            </div>
            <div class="price-box">
                ${hasDiscount
                    ? `<span class="old-price">${product.price} EGP</span>
                       <span class="new-price">${product.displayPrice} EGP</span>`
                    : `<span class="price">${product.displayPrice} EGP</span>`
                }
            </div>
            <button class="btn add-to-cart"
                    data-id="${product.id}"
                    data-name="${product.name}"
                    data-price="${product.displayPrice}"
                    data-img="${imageUrl}"
                    style="cursor:pointer; width: 100%; padding: 10px; border-radius: 5px; transition: all 0.3s;">
                    Add to Cart
            </button>
        </div>
    </div>`;
}

/* ===================== 11. SEARCH LOGIC ===================== */
function setupSearch() {
    const searchInput = document.getElementById('search-input');
    const categoryDropdown = document.getElementById('search-category');
    if (!searchInput) return;

    searchInput.addEventListener('input', () => {
        const query = searchInput.value.toLowerCase().trim();
        const selectedCat = categoryDropdown ? categoryDropdown.options[categoryDropdown.selectedIndex].text : "All Category";

        if (query === "") {
            document.getElementById('search-results-container').style.display = 'none';
            document.getElementById('all-home-sections').style.display = 'block';
            document.querySelectorAll('.containers:not(#search-results-container)').forEach(c => c.style.display = 'block');
            document.querySelectorAll('.section1, .section2, .section3, .section5, .section6, .section7, .section8').forEach(s => s.style.display = 'block');
            return;
        }

        const filtered = allProductsData.filter(p => {
            const matchesName = p.name.toLowerCase().includes(query);
            const matchesCat = (selectedCat === "All Category") || (p.categoryName === selectedCat);
            return matchesName && matchesCat;
        });

        renderHomeSearchResults(filtered, query);
    });
}

function renderHomeSearchResults(results, query) {
    const allHomeContent = document.getElementById('all-home-sections');
    if (allHomeContent) allHomeContent.style.display = 'none';

    document.querySelectorAll('.section1, .section2, .section3, .section5, .section6, .section7, .section8, .containers:not(#search-results-container)').forEach(s => {
        s.style.display = 'none';
    });

    const resultsContainer = document.getElementById('search-results-container');
    const resultsGrid = document.getElementById('search-grid-main');
    const statusText = document.getElementById('search-status-text');

    if (resultsContainer && resultsGrid) {
        resultsContainer.style.display = 'block';
        statusText.textContent = `نتائج البحث عن: "${query}" (${results.length})`;

        if (results.length === 0) {
            resultsGrid.innerHTML = `<h3 style="grid-column:1/-1; text-align:center; padding:50px;">لا توجد منتجات مطابقة لهذا البحث</h3>`;
        } else {
            resultsGrid.innerHTML = results.map(createCard).join('');
        }
    }
}

/* ===================== 12. FAVORITES (HEARTS) INTERACTION ===================== */
function setupHearts() {
    document.addEventListener("click", async e => {
        const favBtn = e.target.closest(".fav");
        if (!favBtn) return;

        const icon = favBtn.querySelector("i");
        const productId = favBtn.dataset.id;
        const token = localStorage.getItem('token') || localStorage.getItem('userToken');

        if (!token) {
            alert("Please login first");
            window.location.href = "login.html";
            return;
        }

        const isCurrentlyFav = icon.classList.contains("fa-solid");

        // Toggle UI immediately
        icon.classList.toggle("fa-solid");
        icon.classList.toggle("fa-regular");
        icon.style.color = !isCurrentlyFav ? "red" : "";

        try {
            if (isCurrentlyFav) {
                // Remove
                const response = await fetch(`https://el-handasia.runasp.net/api/Favorites/${productId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    localStorage.removeItem("fav-" + productId);
                    console.log("Removed from server and local");
                }
            } else {
                // Add
                const response = await fetch('https://el-handasia.runasp.net/api/Favorites', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ productId: Number(productId) })
                });
                if (response.ok) {
                    localStorage.setItem("fav-" + productId, "true");
                }
            }
            updateWishlistBadge();
        } catch (err) {
            console.error("API Error:", err);
            // Revert on failure
            icon.classList.toggle("fa-solid");
            icon.classList.toggle("fa-regular");
            icon.style.color = isCurrentlyFav ? "red" : "";
        }
    });
}

/* ===================== 13. SYNC FAVORITES WITH SERVER ===================== */
async function syncFavorites() {
    const token = localStorage.getItem('token') || localStorage.getItem('userToken');
    if (!token) return;

    try {
        const res = await fetch("https://el-handasia.runasp.net/api/Favorites", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (res.ok) {
            const serverFavorites = await res.json();

            // Clear old local favorites
            Object.keys(localStorage).forEach(key => {
                if (key.startsWith('fav-')) {
                    localStorage.removeItem(key);
                }
            });

            // Set new ones from server
            serverFavorites.forEach(item => {
                localStorage.setItem("fav-" + item.productId, "true");
            });

            // Update heart icons on page
            updateHeartsUI();
            updateWishlistBadge();
            console.log("Favorites synced with server.");
        }
    } catch (err) {
        console.error("Sync Error:", err);
    }
}

/* ===================== 14. ADD TO CART ===================== */
function addToCart(productId, productName, productPrice, productImage) {
    if (!isUserLoggedIn()) {
        alert("⚠️ You must log in first!");
        window.location.href = "login.html";
        return;
    }

    const buttons = document.querySelectorAll(`.add-to-cart[data-id="${productId}"]`);
    const myOrange = "#FF6B00";
    const successGreen = "#28a745";
    const originalText = "Add to Cart";

    let cart = JSON.parse(localStorage.getItem("shopping_cart")) || [];
    const existingItem = cart.find(item => item.id == productId);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ id: productId, name: productName, price: productPrice, img: productImage, quantity: 1 });
    }
    localStorage.setItem("shopping_cart", JSON.stringify(cart));

    buttons.forEach(button => {
        button.textContent = "Added! ✓";
        button.style.backgroundColor = successGreen;
        button.style.pointerEvents = "none";
    });

    updateCartBadge();

    setTimeout(() => {
        buttons.forEach(button => {
            button.textContent = originalText;
            button.style.backgroundColor = myOrange;
            button.style.pointerEvents = "auto";
        });
    }, 1000);
}

function setupCartListener() {
    document.addEventListener("click", (e) => {
        const btn = e.target.closest(".add-to-cart");
        if (!btn) return;

        if (!isUserLoggedIn()) {
            alert("Please login first");
            window.location.href = "login.html";
            return;
        }

        const productId = btn.dataset.id;
        const productName = btn.dataset.name;
        const productPrice = btn.dataset.price;
        const productImage = btn.dataset.img;

        addToCart(productId, productName, productPrice, productImage);
    });
}

/* ===================== 15. CART ICON PROTECTION (redirect to login) ===================== */
function protectCartIcon() {
    document.addEventListener("click", (e) => {
        const cartIcon = e.target.closest(
            '.cart, .cart-icon, .header-cart, .fa-shopping-cart, #cart-icon, a[href*="cart"]'
        );
        if (!cartIcon) return;
        if (!isUserLoggedIn()) {
            e.preventDefault();
            e.stopPropagation();
            if (cartAlertShown) return;
            cartAlertShown = true;
            setTimeout(() => {
                window.location.href = "login.html";
                cartAlertShown = false;
            }, 100);
        }
    });
}

/* ===================== 16. LOGOUT FUNCTION ===================== */
async function handleLogout() {
    const refreshToken = localStorage.getItem('refreshToken');
    try {
        if (refreshToken) {
            await fetch("https://el-handasia.runasp.net/api/auth/logout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ refresh_token: refreshToken })
            });
        }
    } catch (error) {
        console.error("Logout API error:", error);
    } finally {
        localStorage.clear();
        window.location.href = "login.html";
    }
}

/* ===================== 17. FAST TOUCH HOVER FOR DROPDOWNS (MOBILE) ===================== */
function setupFastTouchDropdowns() {
    const navWrappers = document.querySelectorAll(".nav-item-wrapper");

    navWrappers.forEach((wrapper) => {
        const categoryLink = wrapper.querySelector(".nav-item");
        const submenu = wrapper.querySelector(".dropdown-menu");

        async function quickLoad() {
            const categoryId = categoryLink?.getAttribute("data-category-id");
            if (!categoryId) return;

            if (submenu && (submenu.innerHTML.trim() === "" || submenu.innerHTML.includes("Loading"))) {
                try {
                    submenu.innerHTML = '<li style="padding:10px; font-size:12px;">Loading...</li>';
                    const response = await fetch(`${window.BASE_URL}/api/SubCategories/Home-by-category/${categoryId}`);
                    const data = await response.json();
                    if (data && data.length > 0) {
                        submenu.innerHTML = data.map(sub => `
                            <li>
                                <a href="Category.html?subId=${sub.id}&subName=${encodeURIComponent(sub.name)}">
                                    ${sub.name}
                                </a>
                            </li>
                        `).join("");
                    } else {
                        submenu.innerHTML = '<li style="padding:10px;">No items found</li>';
                    }
                } catch (e) {
                    submenu.innerHTML = '<li style="padding:10px; color:red;">Error</li>';
                }
            }
        }

        wrapper.addEventListener("mouseenter", quickLoad);
        if (categoryLink) {
            categoryLink.addEventListener("touchstart", function (e) {
                if (window.innerWidth <= 768) {
                    if (!wrapper.classList.contains("active-mobile")) {
                        e.preventDefault();
                        quickLoad();
                        document.querySelectorAll('.nav-item-wrapper').forEach(w => w.classList.remove('active-mobile'));
                        wrapper.classList.add("active-mobile");
                    }
                }
            }, { passive: false });
        }
    });

    document.addEventListener("touchstart", (e) => {
        if (!e.target.closest(".nav-item-wrapper")) {
            document.querySelectorAll(".nav-item-wrapper").forEach(w => w.classList.remove("active-mobile"));
        }
    });
}

/* ===================== 18. CATEGORY DROPDOWN SCROLL (DESKTOP & MOBILE) ===================== */
function setupCategoryScroll() {
    const categoryDropdown = document.getElementById('search-category');
    if (categoryDropdown) {
        categoryDropdown.addEventListener('change', function() {
            const selectedId = this.value;
            if (selectedId === "0") {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            let targetSection = null;
            if (selectedId === "5") {
                targetSection = document.getElementById('slider') || document.querySelector('.section2');
            } else {
                targetSection = document.querySelector(`.containers[data-id="${selectedId}"], .containers[data-category-id="${selectedId}"]`);
            }

            if (targetSection) {
                const headerOffset = 100;
                const elementPosition = targetSection.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
                const navLinks = document.getElementById('nav-links');
                if (navLinks) navLinks.classList.remove('show');
            }
        });
    }
}

/* ===================== 19. INITIALIZE EVERYTHING ON DOMCONTENTLOADED ===================== */
document.addEventListener('DOMContentLoaded', () => {
    // Run only on home page if needed (you can add a check)
    if (document.getElementById("slider") || document.querySelector(".containers")) {
        loadHome();
    }

    setupNavLinks();
    applyRoleBasedUI();
    setupFloatingHeader();
    setupMobileMenus();
    setupCartListener();
    updateCartBadge();
    protectCartIcon();
    setupFastTouchDropdowns();
    setupCategoryScroll();

    // Attach logout to any element with id="logout-btn" (example)
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            handleLogout();
        });
    }

    // Resize listener for cart badge
    window.addEventListener('resize', updateCartBadge);
});
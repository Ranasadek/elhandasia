function updateBreadcrumbs(currentPageName) {
    const breadcrumbContainer = document.getElementById('dynamic-checkout-breadcrumbs');
    if (!breadcrumbContainer) return;

    // 1. جلب المسار المخزن أو البدء بالرئيسية
    let path = JSON.parse(sessionStorage.getItem('breadcrumbPath')) || [{name: 'Home', url: 'index.html'}];

    // 2. منع التكرار: لو الصفحة موجودة قبل كدة في المسار، ارجع لحد عندها وامسح اللي بعدها
    const existsIndex = path.findIndex(p => p.name === currentPageName);
    if (existsIndex !== -1) {
        path = path.slice(0, existsIndex + 1);
    } else {
        // إضافة الصفحة الحالية للمسار
        path.push({ name: currentPageName, url: window.location.href });
    }

    // 3. حفظ المسار الجديد
    sessionStorage.setItem('breadcrumbPath', JSON.stringify(path));

    // 4. عرض المسار في الصفحة
    breadcrumbContainer.innerHTML = path.map((item, index) => {
        const isLast = index === path.length - 1;
        if (isLast) {
            return `<span class="current">${item.name}</span>`;
        }
        return `
            <a href="${item.url}">${item.name}</a>
            <span>/</span>
        `;
    }).join('');
}
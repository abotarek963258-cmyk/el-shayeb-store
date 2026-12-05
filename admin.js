
(() => {
  "use strict";

  const cfg = window.SHAYEB_CONFIG || {};
  const $ = selector => document.querySelector(selector);

  let key = "";
  let products = [];

  const MAX_UPLOAD_BYTES = 3.5 * 1024 * 1024;

  /* =========================
     NOTIFICATIONS
     ========================= */

  function notice(message, type = "success") {
    const box = $("#notice");
    box.textContent = message;
    box.className = `notice show ${type}`;
  }

  function friendlyError(error) {
    const message = String(error.message || error);

    const messages = {
      invalid_admin_key: "مفتاح الإدارة غير صحيح.",
      ADMIN_KEY_not_configured: "مفتاح الإدارة غير مضبوط في إعدادات الخادم.",
      GITHUB_TOKEN_not_configured: "لم يتم إعداد تصريح رفع الصور في Apps Script.",
      image_type_not_supported: "نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WEBP.",
      invalid_image_data: "تعذر قراءة الصورة. اختر صورة أخرى.",
      empty_image: "الصورة المختارة فارغة.",
      image_too_large_max_3_5mb: "حجم الصورة بعد التجهيز أكبر من الحد المسموح.",
      name_and_category_required: "اسم المنتج والقسم مطلوبان.",
      product_not_found: "المنتج المطلوب غير موجود.",
      product_id_required: "رقم المنتج غير موجود."
    };

    if (messages[message]) return messages[message];

    if (message.includes("github_upload_failed_401") ||
        message.includes("github_upload_failed_403")) {
      return "GitHub رفض صلاحية الرفع. راجع تصريح GITHUB_TOKEN وصلاحية Contents.";
    }

    if (message.includes("github_upload_failed_404")) {
      return "لم يتم العثور على المستودع أو الفرع المطلوب في GitHub.";
    }

    return message;
  }

  /* =========================
     API CONNECTION
     ========================= */

  async function api(action, payload = {}) {
    if (!cfg.apiUrl) {
      throw new Error("لم يتم إعداد رابط Apps Script في config.js.");
    }

    const response = await fetch(cfg.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({
        key,
        action,
        ...payload
      })
    });

    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(data.error || "حدث خطأ في الاتصال بالخادم.");
    }

    return data;
  }

  /* =========================
     SAFE DISPLAY HELPERS
     ========================= */

  function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function truthy(value) {
    return value === true ||
      value === 1 ||
      String(value).toLowerCase() === "true";
  }

  function safeImageUrl(value) {
    const url = String(value || "").trim();

    if (/^https?:\/\//i.test(url)) {
      return url;
    }

    return "";
  }

  /* =========================
     LOGIN
     ========================= */

  async function login() {
    key = $("#adminKey").value.trim();

    if (!key) {
      return notice("اكتب مفتاح الإدارة أولًا.", "error");
    }

    $("#loginBtn").disabled = true;
    $("#loginBtn").textContent = "جارٍ تسجيل الدخول...";

    try {
      const data = await api("list");

      if (!Array.isArray(data) && !Array.isArray(data.products)) {
        throw new Error("استجابة غير متوقعة من الخادم.");
      }

      products = Array.isArray(data) ? data : data.products;

      $("#loginPanel").hidden = true;
      $("#dashboard").hidden = false;

      render();
      notice("تم تسجيل الدخول بنجاح.");

    } catch (error) {
      key = "";
      notice(friendlyError(error), "error");

    } finally {
      $("#loginBtn").disabled = false;
      $("#loginBtn").textContent = "تسجيل الدخول";
    }
  }

  /* =========================
     PRODUCT LIST
     ========================= */

  function render() {
    const activeCount = products.filter(p => truthy(p.active)).length;
    const offerCount = products.filter(p => truthy(p.isOffer)).length;

    $("#statTotal").textContent = products.length;
    $("#statActive").textContent = activeCount;
    $("#statOffers").textContent = offerCount;

    const query = $("#filterProducts").value.trim().toLowerCase();

    const filtered = products.filter(product => {
      const name = String(product.name || "").toLowerCase();
      const category = String(product.category || "").toLowerCase();
      const brand = String(product.brand || "").toLowerCase();

      return name.includes(query) ||
        category.includes(query) ||
        brand.includes(query);
    });

    if (!filtered.length) {
      $("#productList").innerHTML =
        '<div class="empty-list">لا توجد منتجات مطابقة للبحث.</div>';
      return;
    }

    $("#productList").innerHTML = `
      <table>
        <thead>
          <tr>
            <th>الصورة</th>
            <th>المنتج</th>
            <th>القسم</th>
            <th>السعر</th>
            <th>الحالة</th>
            <th>إجراءات</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.map(product => {
            const imageUrl = safeImageUrl(product.image);
            const visible = truthy(product.active);

            return `
              <tr>
                <td>
                  ${
                    imageUrl
                      ? `<img class="product-thumb"
                           src="${safe(imageUrl)}"
                           alt="${safe(product.name)}"
                           loading="lazy">`
                      : '<span class="product-no-image">—</span>'
                  }
                </td>
                <td>${safe(product.name)}</td>
                <td>${safe(product.category)}</td>
                <td>${safe(product.offerPrice || product.price || "—")}</td>
                <td>
                  <span class="${visible ? "status-visible" : "status-hidden"}">
                    ${visible ? "ظاهر" : "مخفي"}
                  </span>
                </td>
                <td>
                  <button class="secondary"
                    type="button"
                    data-edit="${safe(product.id)}">تعديل</button>
                  <button class="danger"
                    type="button"
                    data-delete="${safe(product.id)}">حذف</button>
                </td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    `;
  }

  /* =========================
     IMAGE PREVIEW
     ========================= */

  function showImagePreview(source, status = "معاينة الصورة") {
    const preview = $("#imagePreview");
    const wrapper = $("#imagePreviewWrap");

    if (!source) {
      preview.removeAttribute("src");
      wrapper.hidden = true;
      return;
    }

    preview.src = source;
    $("#imageStatus").textContent = status;
    wrapper.hidden = false;
  }

  function clearSelectedImage(clearSavedUrl = true) {
    $("#imageFile").value = "";

    if (clearSavedUrl) {
      $("#image").value = "";
    }

    showImagePreview("");
  }

  function handleImageSelection() {
    const file = $("#imageFile").files[0];

    if (!file) return;

    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowed.includes(file.type)) {
      clearSelectedImage(false);
      notice("اختار صورة بصيغة JPG أو PNG أو WEBP.", "error");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    showImagePreview(previewUrl, "صورة جديدة جاهزة للرفع");

    notice("تم اختيار الصورة. سيتم رفعها عند حفظ المنتج.");
  }

  /* =========================
     IMAGE COMPRESSION
     ========================= */

  async function compressImage(file) {
    let bitmap;

    try {
      bitmap = await createImageBitmap(file);
    } catch (error) {
      throw new Error("تعذر فتح الصورة. جرّب صورة بصيغة JPG أو PNG أو WEBP.");
    }

    try {
      const attempts = [
        { maxSide: 1600, quality: 0.82 },
        { maxSide: 1280, quality: 0.70 },
        { maxSide: 1000, quality: 0.60 }
      ];

      for (const attempt of attempts) {
        const scale = Math.min(
          1,
          attempt.maxSide / Math.max(bitmap.width, bitmap.height)
        );

        const width = Math.max(1, Math.round(bitmap.width * scale));
        const height = Math.max(1, Math.round(bitmap.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("تعذر تجهيز الصورة على هذا الجهاز.");
        }

        context.drawImage(bitmap, 0, 0, width, height);

        const blob = await new Promise(resolve => {
          canvas.toBlob(
            resolve,
            "image/webp",
            attempt.quality
          );
        });

        if (!blob) {
          throw new Error("تعذر ضغط الصورة.");
        }

        if (
          blob.size <= MAX_UPLOAD_BYTES &&
          ["image/webp", "image/png", "image/jpeg"].includes(blob.type)
        ) {
          return blob;
        }
      }

      throw new Error(
        "الصورة كبيرة جدًا حتى بعد الضغط. اختار صورة أصغر."
      );

    } finally {
      bitmap.close();
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(
        new Error("تعذر قراءة الصورة بعد تجهيزها.")
      );

      reader.readAsDataURL(blob);
    });
  }

  /* =========================
     UPLOAD IMAGE TO GITHUB
     ========================= */

  async function uploadSelectedImage() {
    const file = $("#imageFile").files[0];

    if (!file) {
      return $("#image").value.trim();
    }

    notice("جارٍ تجهيز وضغط الصورة...");

    const blob = await compressImage(file);
    const dataUrl = await blobToDataUrl(blob);

    notice("جارٍ رفع الصورة إلى GitHub...");

    const result = await api("uploadImage", {
      image: {
        mimeType: blob.type,
        dataUrl
      }
    });

    if (!result.ok || !result.image) {
      throw new Error("لم يرجع الخادم رابط الصورة بعد الرفع.");
    }

    $("#image").value = result.image;
    $("#imageFile").value = "";

    showImagePreview(result.image, "تم رفع الصورة بنجاح");

    return result.image;
  }

  /* =========================
     PRODUCT FORM
     ========================= */

  function formData() {
    return {
      id: $("#productId").value || undefined,
      name: $("#name").value.trim(),
      category: $("#category").value.trim(),
      brand: $("#brand").value.trim(),
      condition: $("#condition").value,
      price: $("#price").value,
      oldPrice: $("#oldPrice").value,
      offerPrice: $("#offerPrice").value,
      image: $("#image").value.trim(),
      description: $("#description").value.trim(),
      active: $("#active").checked,
      showHome: $("#showHome").checked,
      isOffer: $("#isOffer").checked
    };
  }

  function reset() {
    $("#productForm").reset();

    $("#productId").value = "";
    $("#image").value = "";
    $("#imageFile").value = "";

    $("#active").checked = true;
    $("#showHome").checked = false;
    $("#isOffer").checked = false;

    $("#formTitle").textContent = "إضافة منتج جديد";

    showImagePreview("");
  }

  async function save(event) {
    event.preventDefault();

    const product = formData();

    if (!product.name || !product.category) {
      return notice("اسم المنتج والقسم مطلوبان.", "error");
    }

    const saveButton = $("#saveProductBtn");
    const originalText = saveButton.textContent;

    saveButton.disabled = true;
    saveButton.textContent = "جارٍ الحفظ...";

    try {
      product.image = await uploadSelectedImage();

      const action = product.id ? "edit" : "add";

      notice("جارٍ حفظ بيانات المنتج...");

      await api(action, { product });

      notice("تم حفظ المنتج بنجاح.");
      reset();

      await refresh();

    } catch (error) {
      notice(friendlyError(error), "error");

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = originalText;
    }
  }

  /* =========================
     REFRESH PRODUCTS
     ========================= */

  async function refresh() {
    const data = await api("list");

    products = Array.isArray(data)
      ? data
      : (data.products || []);

    render();
  }

  /* =========================
     EDIT PRODUCT
     ========================= */

  function edit(id) {
    const product = products.find(
      item => String(item.id) === String(id)
    );

    if (!product) return;

    $("#productId").value = product.id || "";

    [
      "name",
      "category",
      "brand",
      "condition",
      "price",
      "oldPrice",
      "offerPrice",
      "description"
    ].forEach(field => {
      $("#" + field).value = product[field] ?? "";
    });

    $("#image").value = product.image || "";
    $("#imageFile").value = "";

    $("#active").checked = truthy(product.active);
    $("#showHome").checked = truthy(product.showHome);
    $("#isOffer").checked = truthy(product.isOffer);

    $("#formTitle").textContent = "تعديل المنتج";

    const imageUrl = safeImageUrl(product.image);

    if (imageUrl) {
      showImagePreview(imageUrl, "الصورة الحالية للمنتج");
    } else {
      showImagePreview("");
    }

    document.getElementById("product-editor").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  /* =========================
     DELETE PRODUCT
     ========================= */

  async function removeProduct(id) {
    if (!confirm("متأكد إنك عايز تحذف المنتج؟")) return;

    try {
      await api("delete", { id });

      notice("تم حذف المنتج.");
      await refresh();

    } catch (error) {
      notice(friendlyError(error), "error");
    }
  }

  /* =========================
     LOGOUT
     ========================= */

  function logout() {
    key = "";
    products = [];

    $("#dashboard").hidden = true;
    $("#loginPanel").hidden = false;
    $("#adminKey").value = "";

    reset();
    notice("تم تسجيل الخروج.");
  }

  /* =========================
     EVENT LISTENERS
     ========================= */

  document.addEventListener("DOMContentLoaded", () => {
    $("#loginBtn").addEventListener("click", login);

    $("#adminKey").addEventListener("keydown", event => {
      if (event.key === "Enter") login();
    });

    $("#productForm").addEventListener("submit", save);

    $("#resetBtn").addEventListener("click", reset);

    $("#logoutBtn").addEventListener("click", logout);

    $("#filterProducts").addEventListener("input", render);

    $("#imageFile").addEventListener("change", handleImageSelection);

    $("#clearImageBtn").addEventListener("click", () => {
      clearSelectedImage(true);
      notice("تمت إزالة الصورة من بيانات المنتج.");
    });

    $("#productList").addEventListener("click", event => {
      const editButton = event.target.closest("[data-edit]");
      const deleteButton = event.target.closest("[data-delete]");

      if (editButton) {
        edit(editButton.dataset.edit);
      }

      if (deleteButton) {
        removeProduct(deleteButton.dataset.delete);
      }
    });
  });

})();

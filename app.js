(() => {
"use strict";
const cfg = window.SHAYEB_CONFIG || {};
const $ = (s,root=document)=>root.querySelector(s);
const money = n => `${Number(n||0).toLocaleString("ar-EG")} ${cfg.currency||"جنيه"}`;
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const demoProducts = [
 {id:"demo-1",name:"هاتف ذكي — أضف بيانات المنتج من لوحة الإدارة",category:"موبايلات",condition:"جديد",price:0,image:"",description:"ده نموذج تجريبي. اربط قاعدة البيانات وأضف منتجات المتجر الفعلية.",active:true,showHome:true},
 {id:"demo-2",name:"سماعة لاسلكية — نموذج تجريبي",category:"سماعات",condition:"جديد",price:0,image:"",description:"أضف تفاصيل المنتج وصوره وأسعاره من لوحة الإدارة.",active:true,showHome:true}
];
let products = [];
async function loadProducts(){
  try{
    if(cfg.apiUrl){
      const r=await fetch(`${cfg.apiUrl}?action=list&_=${Date.now()}`,{cache:"no-store"});
      if(!r.ok) throw new Error("تعذر الاتصال بمصدر المنتجات");
      const data=await r.json();
      if(Array.isArray(data)) products=data;
      else if(Array.isArray(data.products)) products=data.products;
      else throw new Error("صيغة بيانات غير متوقعة");
    }else{
      const saved=localStorage.getItem(cfg.cacheKey||"shayeb_store_products_v1");
      products=saved?JSON.parse(saved):demoProducts;
    }
  }catch(e){
    const saved=localStorage.getItem(cfg.cacheKey||"shayeb_store_products_v1");
    products=saved?JSON.parse(saved):demoProducts;
    console.warn(e);
  }
  products=products.filter(p=>p.active!==false && String(p.active).toLowerCase()!=="false");
  renderHome(); renderCatalog(); renderProductDetail(); window.dispatchEvent(new Event("shayeb:products-loaded"));
}
function card(p){
 const img=p.image?`<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">`:`<span class="product-placeholder">▣</span>`;
 const price=Number(p.offerPrice||p.price||0);
 const orderText = `عايز أطلب المنتج: ${p.name}${price ? ` — السعر: ${money(price)}` : ""}`;
 return `<article class="product-card"><a href="product.html?id=${encodeURIComponent(p.id)}"><div class="product-image">${img}</div><div class="product-info"><small class="product-category">${esc(p.category||"منتجات")}</small><h3>${esc(p.name)}</h3><div class="price">${price?money(price):"اسأل عن السعر"}</div>${p.oldPrice?`<del class="old-price">${money(p.oldPrice)}</del>`:""}</div></a><div class="card-actions"><button data-add="${esc(p.id)}">أضف للسلة</button><button class="wish" data-wish="${esc(p.id)}" aria-label="أضف للمفضلة">♡</button></div><a class="order-direct" target="_blank" rel="noopener" href="https://wa.me/${cfg.whatsapp||"201141579941"}?text=${encodeURIComponent(orderText)}">اطلب مباشرة</a></article>`;
}
function renderHome(){const el=$("#homeProducts");if(el){const list=products.filter(p=>p.showHome===true||String(p.showHome).toLowerCase()==="true").slice(0,8);el.innerHTML=list.length?list.map(card).join(""):'<div class="empty-state">لسه مفيش منتجات مضافة للصفحة الرئيسية.</div>';} }
function renderCatalog(){
 const el=$("#catalogProducts"); if(!el)return;
 const params=new URLSearchParams(location.search), q=(($("#searchInput")?.value)||params.get("q")||"").trim().toLowerCase();
 const cat=$("#categoryFilter")?.value||params.get("category")||"";
 const cond=$("#conditionFilter")?.value||"";
 const sort=$("#sortFilter")?.value||"newest";
 let list=products.filter(p=>(!q||`${p.name} ${p.category} ${p.brand||""}`.toLowerCase().includes(q))&&(!cat||p.category===cat)&&(!cond||p.condition===cond));
 if(sort==="price-low")list.sort((a,b)=>(+a.price||0)-(+b.price||0));
 if(sort==="price-high")list.sort((a,b)=>(+b.price||0)-(+a.price||0));
 el.innerHTML=list.length?list.map(card).join(""):'<div class="empty-state">مفيش منتجات مطابقة للبحث حاليًا.</div>';
 const select=$("#categoryFilter");
 if(select&&select.options.length===1){[...new Set(products.map(p=>p.category).filter(Boolean))].sort().forEach(c=>select.add(new Option(c,c)));if(cat)select.value=cat;}
}
function renderProductDetail(){
 const el=$("#productDetail");if(!el)return;
 const id=new URLSearchParams(location.search).get("id"),p=products.find(x=>String(x.id)===String(id));
 if(!p){el.innerHTML='<div class="empty-state">المنتج غير موجود أو لم يتم نشره.</div>';return;}
 el.innerHTML=`<article class="detail-card"><div>${p.image?`<img src="${esc(p.image)}" alt="${esc(p.name)}">`:'<div class="product-placeholder">▣</div>'}</div><div><small class="eyebrow">${esc(p.category||"EL SHAYEB STORE")}</small><h1>${esc(p.name)}</h1><div class="price">${p.offerPrice||p.price?money(p.offerPrice||p.price):"اسأل عن السعر"}</div><p>${esc(p.description||"للاستفسار عن تفاصيل المنتج، تواصل معنا.")}</p><p>الحالة: ${esc(p.condition||"غير محدد")}</p><div class="card-actions"><button data-add="${esc(p.id)}">أضف للسلة</button><button class="wish" data-wish="${esc(p.id)}">♡</button></div><p><a class="btn primary" target="_blank" rel="noopener" href="https://wa.me/${cfg.whatsapp||"201141579941"}?text=${encodeURIComponent("عايز أطلب المنتج: "+p.name+(p.offerPrice||p.price?" — السعر: "+money(p.offerPrice||p.price):""))}">اطلب مباشرة</a></p></div></article>`;
}
document.addEventListener("input",e=>{if(e.target.id==="searchInput")renderCatalog()});
document.addEventListener("change",e=>{if(["categoryFilter","conditionFilter","sortFilter"].includes(e.target.id))renderCatalog()});
document.addEventListener("submit",e=>{if(e.target.id==="catalogSearch"){e.preventDefault();renderCatalog()}});
document.addEventListener("DOMContentLoaded",()=>{$("#year")&&($("#year").textContent=new Date().getFullYear());loadProducts()});
window.ShayebStore={get products(){return products},reload:loadProducts,renderProductDetail,card,money,escape:esc};
})();
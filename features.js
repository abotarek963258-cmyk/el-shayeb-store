(() => {
"use strict";
const cfg=window.SHAYEB_CONFIG||{};
const CART="shayeb_cart_v1", WISH="shayeb_wishlist_v1";
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||"[]")}catch{return []}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
function counts(){const c=read(CART),w=read(WISH);const cc=document.querySelector("#cartCount"),wc=document.querySelector("#wishCount");if(cc)cc.textContent=c.reduce((n,x)=>n+(x.qty||1),0);if(wc)wc.textContent=w.length;}
document.addEventListener("click",e=>{
 const add=e.target.closest("[data-add]"); if(add){const id=add.dataset.add,c=read(CART),found=c.find(x=>String(x.id)===String(id));if(found)found.qty=Math.min(99,(found.qty||1)+1);else c.push({id,qty:1});write(CART,c);counts();add.textContent="تمت الإضافة ✓";setTimeout(()=>add.textContent="أضف للسلة",1200);}
 const wish=e.target.closest("[data-wish]");if(wish){const id=wish.dataset.wish,w=read(WISH),i=w.indexOf(id);if(i>=0)w.splice(i,1);else w.push(id);write(WISH,w);counts();wish.textContent=i>=0?"♡":"♥";}
});
document.addEventListener("DOMContentLoaded",()=>{
 counts();const panel=document.querySelector("#cartPanel");if(!panel)return;
 const cart=read(CART);if(!cart.length)return;
 const products=window.ShayebStore?.products||[];
 const lines=cart.map(item=>{const p=products.find(x=>String(x.id)===String(item.id));return p?`${p.name} × ${item.qty}`:null;}).filter(Boolean);
 if(lines.length)panel.innerHTML=`<p>${lines.map(x=>`• ${String(x).replace(/[&<>]/g,"")}`).join("<br>")}</p><a class="btn primary" href="https://wa.me/${cfg.whatsapp||"201141579941"}?text=${encodeURIComponent("طلب من الشايب ستور:\n"+lines.join("\n"))}">إرسال الطلب عبر واتساب</a>`;
});
})();
const defaults=[
 {id:1,name:'طيران الإمارات 2020',category:'طيران تجاري',price:420,stock:5,image:'assets/365fcb46-a74d-48d9-b0b7-1dd1a34c3858.jpg'},
 {id:2,name:'فلاي دبي',category:'طيران تجاري',price:290,stock:5,image:'assets/96131cf8-07c0-4888-8845-285df718c4ac.jpg'},
 {id:3,name:'Gulf Air',category:'طيران تجاري',price:350,stock:5,image:'assets/b726b8c9-fb03-43a2-948b-4f4ca66f8025.jpg'},
 {id:4,name:'الاتحاد للطيران',category:'طيران تجاري',price:380,stock:5,image:'assets/eb4ff346-3eb2-4c08-9cd2-b3c2ba26f425.jpg'},
 {id:5,name:'الطيران العماني',category:'طيران تجاري',price:360,stock:5,image:'assets/ffb624c1-2a41-41b9-b5a7-5bb29a7dc9b9.jpg'}
];
const SUPABASE_URL='https://vauyglokwkrmquzgplni.supabase.co';
const SUPABASE_KEY='sb_publishable_FEf-c_f5GszH_uD7BCWAbA_iSYGdNyA';
let products=JSON.parse(localStorage.getItem('pilot-imran-products'))||defaults;
let cartItems=JSON.parse(localStorage.getItem('pilot-imran-cart'))||[],activeFilter='الكل';
let accessToken=localStorage.getItem('pilot-imran-access-token')||'';
const grid=document.getElementById('productGrid'),adminProducts=document.getElementById('adminProducts');
async function supabaseRequest(path,options={}){
 const headers={'apikey':SUPABASE_KEY,'Content-Type':'application/json'};
 if(accessToken)headers.Authorization=`Bearer ${accessToken}`;
 let response;
 try{
  response=await fetch(`${SUPABASE_URL}${path}`,{...options,headers:{...headers,...options.headers}});
 }catch(error){
  throw new Error(`تعذر الاتصال بـ Supabase. تحقق من عنوان المشروع أو اتصال الإنترنت (${error.message})`);
 }
 if(!response.ok){
  let message='تعذر الاتصال بقاعدة البيانات';
  try{const body=await response.json();message=body.message||body.error_description||message}catch{}
  throw new Error(message);
 }
 if(response.status===204)return null;
 return response.json();
}
async function uploadProductImage(file){
 if(!accessToken)throw new Error('سجلي الدخول للإدارة أولًا');
 if(!file)throw new Error('');
 const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');
 const path=`${Date.now()}-${safeName}`;
 const result=await fetch(`${SUPABASE_URL}/storage/v1/object/product-images/${encodeURIComponent(path)}`,{
  method:'POST',
  headers:{apikey:SUPABASE_KEY,Authorization:`Bearer ${accessToken}`,'Content-Type':file.type,'x-upsert':'true'},
  body:file
 });
 if(!result.ok){
  let message='تعذر رفع الصورة';
  try{const body=await result.json();message=body.message||body.error||message}catch{}
  throw new Error(message);
 }
 return `${SUPABASE_URL}/storage/v1/object/public/product-images/${encodeURIComponent(path)}`;
}
async function loadSharedStore(){
 try{
  const [sharedProducts,settings]=await Promise.all([
   supabaseRequest('/rest/v1/products?select=*&order=sort_order.asc'),
   supabaseRequest('/rest/v1/site_settings?select=*')
  ]);
  if(sharedProducts?.length)products=sharedProducts.map(p=>({id:p.id,name:p.name,category:p.category,price:Number(p.price),stock:Number(p.stock||0),image:p.image}));
  if(settings?.length){
   const values=Object.fromEntries(settings.map(row=>[row.key,row.value]));
   if(values.heroEyebrow)document.querySelector('[data-i18n="heroEyebrow"]').textContent=values.heroEyebrow;
   if(values.heroTitle)document.querySelector('[data-i18n="heroTitle"]').innerHTML=values.heroTitle;
   if(values.heroText)document.querySelector('[data-i18n="heroText"]').textContent=values.heroText;
   if(values.storyTitle)document.getElementById('storyTitle').textContent=values.storyTitle;
   if(values.storyText)document.getElementById('storyText').textContent=values.storyText;
  }
  render();
 }catch(error){console.warn(error.message)}
}
async function save(){
 localStorage.setItem('pilot-imran-products',JSON.stringify(products));
 if(accessToken){
  try{
   await supabaseRequest('/rest/v1/products',{method:'POST',headers:{'Prefer':'resolution=merge-duplicates'},body:JSON.stringify(products.map((p,index)=>({id:p.id,name:p.name,category:p.category,price:p.price,stock:Number(p.stock||0),image:p.image,sort_order:index})))});
  }catch(error){document.getElementById('adminStatus').textContent=error.message}
 }
 render();
}
function saveCart(){localStorage.setItem('pilot-imran-cart',JSON.stringify(cartItems));renderCart();}
function renderCart(){
 const count=cartItems.reduce((sum,item)=>sum+item.qty,0);
 document.getElementById('cartCount').textContent=count;
 document.getElementById('cartItems').innerHTML=cartItems.length?cartItems.map(item=>`
  <div class="cart-item">
   <img src="${item.image}" alt="${item.name}">
   <div><h4>${item.name}</h4><p>${item.price} ر.ع</p><div class="cart-qty"><button data-cart-minus="${item.id}">−</button><span>${item.qty}</span><button data-cart-plus="${item.id}">＋</button></div></div>
   <button data-cart-remove="${item.id}" title="حذف" style="border:0;background:none;color:#a64d4d;cursor:pointer">⌫</button>
  </div>`).join(''):'<div class="empty-cart">السلة فارغة<br><small>اختَر طائرة وأضِفها هنا</small></div>';
 const total=cartItems.reduce((sum,item)=>sum+item.price*item.qty,0);
 document.getElementById('cartTotal').textContent=`${total} ر.ع`;
 document.getElementById('instagramOrder').disabled=!cartItems.length;
}
function render(){
 const visible=activeFilter==='الكل'?products:products.filter(p=>p.category===activeFilter);
 grid.innerHTML=visible.map(p=>`<article class="product-card"><div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="stock-badge ${Number(p.stock||0)<=0?'out':''}">${Number(p.stock||0)>0?`متوفر ${p.stock}`:'نفد المخزون'}</span>${Number(p.stock||0)>0?`<button class="quick-add" data-id="${p.id}" aria-label="إضافة للسلة">＋</button>`:''}</div><div class="product-meta"><div><h3>${p.name}</h3><p>${p.category}</p></div><div class="product-price">${p.price} ر.ع</div></div></article>`).join('')||(products.length?'<p>لا توجد منتجات في هذه الفئة.</p>':'<div class="empty-catalog"><p>قائمة المنتجات فارغة.</p><button data-restore-products>استعادة نماذج الطائرات</button></div>');
 adminProducts.innerHTML=products.map(p=>`<div class="admin-product"><img src="${p.image}" alt=""><div><h4>${p.name}</h4><p>${p.category} · ${p.price} ر.ع · مخزون ${p.stock||0}</p></div><div class="admin-actions"><button data-edit="${p.id}" title="تعديل">✎</button><button data-delete="${p.id}" title="حذف">⌫</button></div></div>`).join('');
 document.getElementById('productCount').textContent=products.length;
}
function openAdmin(){document.getElementById('adminPanel').classList.add('open');document.getElementById('overlay').classList.add('open');document.getElementById('adminPanel').setAttribute('aria-hidden','false')}
function closeAdmin(){document.getElementById('adminPanel').classList.remove('open');document.getElementById('overlay').classList.remove('open');document.getElementById('adminPanel').setAttribute('aria-hidden','true')}
document.getElementById('closeAdmin').onclick=closeAdmin;
document.getElementById('overlay').onclick=()=>{closeAdmin();closeCart();};
if(new URLSearchParams(location.search).get('manage')==='1')openAdmin();
document.getElementById('filters').onclick=e=>{if(e.target.dataset.filter){activeFilter=e.target.dataset.filter;document.querySelectorAll('.filters button').forEach(b=>b.classList.remove('active'));e.target.classList.add('active');render()}};
grid.onclick=e=>{
 if(e.target.closest('[data-restore-products]')){products=[...defaults];save();return}
 if(e.target.dataset.id){
  const id=Number(e.target.dataset.id),product=products.find(p=>p.id===id);
  if(!product)return;
  if(Number(product.stock||0)<=0)return;
  const existing=cartItems.find(item=>item.id===id);
  if(existing){if(existing.qty<Number(product.stock||0))existing.qty++}else cartItems.push({id:product.id,name:product.name,price:product.price,stock:Number(product.stock||0),image:product.image,qty:1});
  saveCart();openCart();
 }
};
function openCart(){document.getElementById('cartPanel').classList.add('open');document.getElementById('cartPanel').setAttribute('aria-hidden','false');document.getElementById('overlay').classList.add('open')}
function closeCart(){document.getElementById('cartPanel').classList.remove('open');document.getElementById('cartPanel').setAttribute('aria-hidden','true');document.getElementById('overlay').classList.remove('open')}
document.getElementById('cartBtn').onclick=openCart;
document.getElementById('closeCart').onclick=closeCart;
document.getElementById('cartItems').onclick=e=>{
 const plus=e.target.dataset.cartPlus,minus=e.target.dataset.cartMinus,remove=e.target.dataset.cartRemove;
 if(plus){const item=cartItems.find(x=>x.id==plus);if(item&&item.qty<Number(item.stock||9999))item.qty++}
 if(minus){const item=cartItems.find(x=>x.id==minus);if(item){item.qty--;if(item.qty<=0)cartItems=cartItems.filter(x=>x.id!=minus)}}
 if(remove)cartItems=cartItems.filter(x=>x.id!=remove);
 if(plus||minus||remove)saveCart();
};
document.getElementById('instagramOrder').onclick=()=>{
 const arLines=cartItems.map(item=>`• ${item.name} × ${item.qty} — ${item.price*item.qty} ر.ع`);
 const text=`مرحبا The Pilot Imran Store 👋\nأريد طلب:\n${arLines.join('\n')}\nالمجموع: ${cartItems.reduce((sum,item)=>sum+item.price*item.qty,0)} ر.ع`;
 document.getElementById('orderText').value=text;
 document.getElementById('orderDialog').showModal();
};
document.getElementById('closeOrderDialog').onclick=()=>document.getElementById('orderDialog').close();
document.getElementById('copyOrder').onclick=async()=>{
 const button=document.getElementById('copyOrder'),text=document.getElementById('orderText');
 await navigator.clipboard?.writeText(text.value).catch(()=>{});
 text.select();
 button.textContent='تم نسخ الطلب ✓';
 button.classList.add('copied-feedback');
 setTimeout(()=>{button.textContent='نسخ الطلب';button.classList.remove('copied-feedback')},1800);
};
document.getElementById('openInstagram').onclick=()=>window.open('https://www.instagram.com/thepilotimran.store/','_blank','noopener');
adminProducts.onclick=e=>{
 const edit=e.target.dataset.edit,del=e.target.dataset.delete;
 if(edit)openDialog(products.find(p=>p.id==edit));
 if(del){const p=products.find(x=>String(x.id)==String(del));if(p&&confirm(`حذف ${p.name}؟`)){products=products.filter(x=>String(x.id)!=String(del));if(accessToken)supabaseRequest(`/rest/v1/products?id=eq.${del}`,{method:'DELETE'}).catch(error=>{document.getElementById('adminStatus').textContent=error.message});save()}}
};
const dialog=document.getElementById('productDialog');
function openDialog(p=null){
 document.getElementById('dialogTitle').textContent=p?'تعديل المنتج':'إضافة منتج';
 document.getElementById('productId').value=p?p.id:'';
 document.getElementById('nameInput').value=p?p.name:'';
 document.getElementById('categoryInput').value=p?p.category:'طيران تجاري';
 document.getElementById('priceInput').value=p?p.price:'';
 document.getElementById('stockInput').value=p?Number(p.stock||0):1;
 document.getElementById('imageInput').value='';
 document.getElementById('imageUrlInput').value=p?p.image.startsWith('assets/')?'':p.image:'';
 dialog.showModal();
}
document.getElementById('addProduct').onclick=()=>openDialog();document.getElementById('closeDialog').onclick=()=>dialog.close();
document.getElementById('productForm').onsubmit=async e=>{
 e.preventDefault();
 const id=document.getElementById('productId').value;
 const file=document.getElementById('imageInput').files[0];
 const url=document.getElementById('imageUrlInput').value.trim();
 try{
  let image=url;
  if(file)image=await uploadProductImage(file);
  if(!image){throw new Error('اختاري صورة للمنتج أو أدخلي رابطًا')}
  const item={id:id?Number(id):Date.now(),name:document.getElementById('nameInput').value.trim(),category:document.getElementById('categoryInput').value,price:Number(document.getElementById('priceInput').value),stock:Number(document.getElementById('stockInput').value),image};
  if(id)products=products.map(p=>p.id==id?item:p);else products.unshift(item);
  await save();
  dialog.close();
 }catch(error){document.getElementById('adminStatus').textContent=error.message}
};
renderCart();
render();

const translations={
 ar:{
  navHome:'الرئيسية',navShop:'المتجر',navStory:'قصتنا',admin:'لوحة التحكم',
  heroEyebrow:'اطير بخيالك 🚀',heroTitle:'اجمع طائراتك،<br><em>واصنع عالمك!</em>',
  heroText:'نماذج طيران حلوة وبتفاصيل رهيبة، اختار الطائرة المفضلة وابدأ مجموعتك.',
  shopNow:'تسوّق الآن',filterAll:'الكل',filterAirlines:'طيران تجاري',
  catalogEyebrow:'اختيارات بايلوت عمران',catalogTitle:'الأكثر رواجًا'
 },
 en:{
  navHome:'Home',navShop:'Shop',navStory:'Our Story',admin:'Dashboard',
  heroEyebrow:'Fly Your Imagination 🚀',heroTitle:'Collect aircraft,<br><em>build your world!</em>',
  heroText:'Awesome aircraft models with amazing details. Pick your favorite and start your collection.',
  shopNow:'Shop Now',filterAll:'All',filterAirlines:'Commercial Airlines',
  catalogEyebrow:"The Pilot Imran Selection",catalogTitle:'Most Popular'
 }
};
let currentLang=localStorage.getItem('pilot-imran-lang')||'ar';
function applyLanguage(lang){
 currentLang=lang;
 document.documentElement.lang=lang;
 document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 document.getElementById('langBtn').textContent=lang==='ar'?'EN':'ع';
 document.querySelectorAll('[data-i18n]').forEach(el=>{
  const key=el.dataset.i18n;
  if(translations[lang][key]) el.innerHTML=translations[lang][key];
 });
 localStorage.setItem('pilot-imran-lang',lang);
}
document.getElementById('langBtn').addEventListener('click',()=>applyLanguage(currentLang==='ar'?'en':'ar'));
applyLanguage(currentLang);

async function setAdminSession(email,password,signup=false){
 const status=document.getElementById('adminStatus');
 status.textContent=signup?'جارٍ إنشاء الحساب...':'جارٍ تسجيل الدخول...';
 try{
  const path=signup?'/auth/v1/signup':'/auth/v1/token?grant_type=password';
  const data=await supabaseRequest(path,{method:'POST',body:JSON.stringify({email,password})});
  if(data.access_token){
   accessToken=data.access_token;
   localStorage.setItem('pilot-imran-access-token',accessToken);
   status.textContent='تم تسجيل الدخول';
   document.getElementById('settingsEditor').hidden=false;
   document.getElementById('adminLogin').hidden=true;
   document.getElementById('adminSignup').hidden=true;
   document.getElementById('adminLogout').hidden=false;
   loadSettingsEditor();
  }else if(signup){
   status.textContent='تم إنشاء الحساب. راجع بريدك لتفعيل الحساب إن كان مطلوبًا.';
  }
 }catch(error){status.textContent=error.message}
}
document.getElementById('adminLogin').onclick=()=>{
 setAdminSession(document.getElementById('adminEmail').value.trim(),document.getElementById('adminPassword').value);
};
document.getElementById('adminSignup').onclick=()=>{
 setAdminSession(document.getElementById('adminEmail').value.trim(),document.getElementById('adminPassword').value,true);
};
document.getElementById('adminLogout').onclick=()=>{
 accessToken='';
 localStorage.removeItem('pilot-imran-access-token');
 document.getElementById('settingsEditor').hidden=true;
 document.getElementById('adminLogin').hidden=false;
 document.getElementById('adminSignup').hidden=false;
 document.getElementById('adminLogout').hidden=true;
 document.getElementById('adminStatus').textContent='تم تسجيل الخروج';
};
async function loadSettingsEditor(){
 try{
  const settings=await supabaseRequest('/rest/v1/site_settings?select=*');
  const values=Object.fromEntries(settings.map(row=>[row.key,row.value]));
  document.getElementById('heroEyebrowSetting').value=values.heroEyebrow||document.querySelector('[data-i18n="heroEyebrow"]').textContent;
  document.getElementById('heroTitleSetting').value=values.heroTitle||document.querySelector('[data-i18n="heroTitle"]').textContent;
  document.getElementById('heroTextSetting').value=values.heroText||document.querySelector('[data-i18n="heroText"]').textContent;
  document.getElementById('storyTitleSetting').value=values.storyTitle||document.getElementById('storyTitle').textContent;
  document.getElementById('storyTextSetting').value=values.storyText||document.getElementById('storyText').textContent;
 }catch(error){document.getElementById('adminStatus').textContent=error.message}
}
document.getElementById('saveSettings').onclick=async()=>{
 const rows=[
  {key:'heroEyebrow',value:document.getElementById('heroEyebrowSetting').value.trim()},
  {key:'heroTitle',value:document.getElementById('heroTitleSetting').value.trim()},
  {key:'heroText',value:document.getElementById('heroTextSetting').value.trim()},
  {key:'storyTitle',value:document.getElementById('storyTitleSetting').value.trim()},
  {key:'storyText',value:document.getElementById('storyTextSetting').value.trim()}
 ];
 try{
  await supabaseRequest('/rest/v1/site_settings',{method:'POST',headers:{'Prefer':'resolution=merge-duplicates'},body:JSON.stringify(rows)});
  if(rows[0].value)document.querySelector('[data-i18n="heroEyebrow"]').textContent=rows[0].value;
  if(rows[1].value)document.querySelector('[data-i18n="heroTitle"]').innerHTML=rows[1].value;
  if(rows[2].value)document.querySelector('[data-i18n="heroText"]').textContent=rows[2].value;
  if(rows[3].value)document.getElementById('storyTitle').textContent=rows[3].value;
  if(rows[4].value)document.getElementById('storyText').textContent=rows[4].value;
  document.getElementById('adminStatus').textContent='تم حفظ الأقسام';
 }catch(error){document.getElementById('adminStatus').textContent=error.message}
};
if(accessToken){
 document.getElementById('settingsEditor').hidden=false;
 document.getElementById('adminLogin').hidden=true;
 document.getElementById('adminSignup').hidden=true;
 document.getElementById('adminLogout').hidden=false;
 loadSettingsEditor();
}
loadSharedStore();

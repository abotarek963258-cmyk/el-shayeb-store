/*
 * EL SHAYEB STORE — Google Apps Script starter backend
 * أنشئ Google Sheet مستقلًا للشايب ستور، ثم ضع SHEET_ID و ADMIN_KEY
 * في Project Settings > Script Properties.
 */
const SHEET_ID = "PUT_NEW_SHAYEB_SPREADSHEET_ID_HERE";
const ADMIN_KEY_PROPERTY = "ADMIN_KEY";
const PRODUCTS_SHEET = "Products";
const HEADERS = ["id","name","category","brand","condition","price","oldPrice","offerPrice","image","description","active","showHome","isOffer","createdAt","updatedAt"];

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || "list";
  if (action === "list") return json_(listProducts_().filter(p => truthy_(p.active)));
  return json_({error:"unknown_action"});
}
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    requireAdmin_(body.key);
    const action = String(body.action || "");
    if (action === "list") return json_(listProducts_());
    if (action === "add") return json_(saveProduct_(body.product || {}, false));
    if (action === "edit") return json_(saveProduct_(body.product || {}, true));
    if (action === "delete") return json_(deleteProduct_(body.id));
    return json_({error:"unknown_action"});
  } catch (err) {
    return json_({error:String(err.message || err)});
  }
}
function setupStore() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(PRODUCTS_SHEET);
  if (!sh) sh = ss.insertSheet(PRODUCTS_SHEET);
  if (sh.getLastRow() === 0) sh.appendRow(HEADERS);
  PropertiesService.getScriptProperties().setProperty("STORE_SETUP_DONE","true");
  return "Products sheet ready";
}
function requireAdmin_(supplied) {
  const expected = PropertiesService.getScriptProperties().getProperty(ADMIN_KEY_PROPERTY);
  if (!expected) throw new Error("ADMIN_KEY_not_configured");
  if (!supplied || String(supplied) !== expected) throw new Error("invalid_admin_key");
}
function sheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(PRODUCTS_SHEET);
  if (!sh) { setupStore(); sh = ss.getSheetByName(PRODUCTS_SHEET); }
  return sh;
}
function listProducts_() {
  const sh = sheet_(), values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(String);
  return values.slice(1).filter(r => r.some(v => v !== "")).map(r => {
    const p = {}; headers.forEach((h,i) => p[h] = r[i]);
    return p;
  });
}
function saveProduct_(p, editing) {
  if (!p.name || !p.category) throw new Error("name_and_category_required");
  const sh = sheet_(), rows = sh.getDataRange().getValues(), headers = rows[0].map(String);
  const id = editing ? String(p.id || "") : Utilities.getUuid();
  if (editing && !id) throw new Error("product_id_required");
  const now = new Date().toISOString();
  const record = Object.assign({}, p, {id, createdAt:p.createdAt || now, updatedAt:now});
  const row = headers.map(h => record[h] === undefined ? "" : record[h]);
  if (editing) {
    const index = rows.findIndex((r,i) => i > 0 && String(r[headers.indexOf("id")]) === id);
    if (index < 1) throw new Error("product_not_found");
    sh.getRange(index+1,1,1,headers.length).setValues([row]);
  } else {
    sh.appendRow(row);
  }
  return {ok:true,id};
}
function deleteProduct_(id) {
  if (!id) throw new Error("product_id_required");
  const sh = sheet_(), rows = sh.getDataRange().getValues(), headers = rows[0].map(String), col = headers.indexOf("id");
  const index = rows.findIndex((r,i) => i > 0 && String(r[col]) === String(id));
  if (index < 1) throw new Error("product_not_found");
  sh.deleteRow(index+1);
  return {ok:true};
}
function truthy_(v) { return v === true || v === 1 || String(v).toLowerCase() === "true"; }
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

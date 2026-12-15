'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const PUBLIC_UPLOADS_DIR = path.join(ROOT_DIR, 'public', 'uploads');
const PUBLIC_CATALOG_FILE = path.join(ROOT_DIR, 'public', 'data', 'catalog.json');
const CATALOG_FILE = path.join(DATA_DIR, 'catalog.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const INVOICES_FILE = path.join(DATA_DIR, 'invoices.json');
const INVOICE_SETTINGS_FILE = path.join(DATA_DIR, 'invoice-settings.json');
const INVOICE_CATALOG_FILE = path.join(DATA_DIR, 'invoice-catalog.json');

const DEFAULT_GDRIVE_FOLDER_ID = '1W8wTEg03Aqiv-rJHvoFngwYpg1u-Hjlw';

const ALLOWED_MIME_MAP = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const PROTECTED_SAMPLE_FILES = new Set([
  'NB-03A-FROST.jpg',
  'NB-07A-STERLING.jpg',
]);

const USER_GAS_BRIDGE_URL = 'https://script.google.com/macros/s/AKfycbxXHr_8hjku8KUjKstMe0NGwQhMRe0fNgq7G-6e05bqRDkFSFtrPHtuGk495NNun65f/exec';

let inMemorySettings = null;
let inMemoryProducts = null;
let inMemoryInvoices = null;
let inMemoryInvoiceSettings = null;
let inMemoryInvoiceCatalog = null;

const DEFAULT_INVOICE_SETTINGS = {
  name: 'GORDEN MAGELANG',
  tagline: 'Spesialis Gorden, Vitrase, Blind, & Aksesoris Rumah Mewah',
  address: 'Jl. Pramudyawardani Borobudur Magelang',
  phone: '0857-4310-3666',
  website: 'www.gordenmagelang.web.id',
  bankName: 'BRI (Bank Rakyat Indonesia)',
  bankAcc: '0409-0101-7979-503',
  bankOwner: 'IIN INDAH SARI',
  terms: '1. Pemesanan diproses setelah DP minimal 50% diterima.\n2. Pelunasan dilakukan saat pemasangan gorden selesai di lokasi.\n3. Garansi servis pemasangan & rel selama 30 hari.',
  signName: 'Gorden Magelang (Owner/Admin)',
  logoBase64: '',
  signBase64: '',
  themeColor: 'gold',
};

const DEFAULT_INVOICE_CATALOG = [
  { name: 'Gorden Blackout Premium Smokering', unit: 'Set', price: 450000, desc: 'Kain Blackout 100% tahan panas, include jahit smokering' },
  { name: 'Gorden Dimout Minimalis Salur', unit: 'Set', price: 325000, desc: 'Kain Dimout 85% motif modern elegan' },
  { name: 'Vitrase Sheer Import Motif Hujan', unit: 'Set', price: 185000, desc: 'Vitrase putih salju motif hujan plisket rapi' },
  { name: 'Vitrase Polos Voil Grade A', unit: 'Set', price: 150000, desc: 'Bahan voil halus lembut tembus cahaya indah' },
  { name: 'Rel Rollet Bulat Gold + Bracket', unit: 'Meter', price: 75000, desc: 'Rel bulat kristal aluminium lengkap tutup & braket' },
  { name: 'Rel Oval / Flexi Aluminium', unit: 'Meter', price: 55000, desc: 'Rel kotak/oval untuk vitrase atau lengkung' },
  { name: 'Aksesoris Tali Tassel Mewah + Hook', unit: 'Set', price: 45000, desc: 'Sepasang tali rumbai + hook mawar' },
  { name: 'Jasa Pasang & Steam Uap Gorden', unit: 'Titik', price: 50000, desc: 'Pemasangan presisi dan steam uap rapi bergelombang' },
];

function ensureDirs() {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch {}
  try { fs.mkdirSync(UPLOADS_DIR, { recursive: true }); } catch {}
  try { fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true }); } catch {}
  try { fs.mkdirSync(path.dirname(PUBLIC_CATALOG_FILE), { recursive: true }); } catch {}
}

const DEFAULT_SETTINGS = {
  storeName: 'Gorden Magelang',
  mainWebsite: 'https://www.gordenmagelang.web.id',
  tagline: 'Foto sampel asli HD — Klik foto untuk zoom detail serat & label, pilih kode favorit Anda lalu kirim langsung ke WhatsApp.',
  whatsapp: '6285734103666',
  address: 'Gorden Magelang — Survey & Ukur Gratis Magelang dan Sekitarnya',
  adminPin: '1234',
  geminiApiKey: '',
  googleDriveFolderId: DEFAULT_GDRIVE_FOLDER_ID,
  googleDriveApiKey: '',
  gasBridgeUrl: process.env.GAS_BRIDGE_URL || USER_GAS_BRIDGE_URL,
};

const SEED_FABRICS = [
  {
    id: 'kain-nb-03a-frost',
    collection: 'NIGHT BLOCK',
    code: 'NB-03A',
    colorName: 'FROST',
    brand: 'SD',
    category: 'Blackout 100%',
    shadingDegree: '100% Blackout',
    composition: '30% Linen 70% Polyester',
    width: '320 cm',
    weight: '260 Gsm/sq.Mtr',
    fireRetardant: 'NFPA260 / British BS4881 (Upon Request)',
    patternTexture: 'Tekstur Anyaman Linen Halus Polos (Matte)',
    roomRecommendation: 'Kamar Tidur Utama, Ruang Tamu Minimalis, Apartemen',
    price: 0,
    unit: 'per meter',
    stockStatus: 'Tersedia',
    imageUrl: '/uploads/NB-03A-FROST.jpg',
    originalFilename: 'NB-03A-FROST.jpg',
    driveFileId: '',
    source: 'local',
    imageMeta: {
      width: 768,
      height: 1024,
      sizeBytes: 0,
      mimeType: 'image/jpeg',
    },
    palette: ['#D2D3D1', '#A5A8AA', '#85888A', '#E3E3E1'],
    description:
      'Kain gorden koleksi NIGHT BLOCK kode NB-03A warna FROST (abu-abu silver terang sejuk) dengan tingkat penahan cahaya 100% Blackout. Terbuat dari perpaduan 30% Linen dan 70% Polyester bertekstur anyaman halus yang elegan, lebar ekstra 320 cm (minim sambungan untuk jendela tinggi), dengan gramasi 260 Gsm/sq.Mtr.',
    rawOcrText:
      'Collection: NIGHT BLOCK | Brand: SD | Color: NB-03A FROST | Shading Degree: 100% Blackout | Composition: 30% Linen 70% Polyester | Width: 320cm | Weight: 260Gsm/sq.Mtr | Fire Retardant NFPA260 British BS4881 Upon Request',
    analysisEngine: 'OCR & Label Reader',
    createdAt: '2026-11-18T14:20:00.000Z',
    updatedAt: '2026-11-18T14:20:00.000Z',
  },
  {
    id: 'kain-nb-07a-sterling',
    collection: 'NIGHT BLOCK',
    code: 'NB-07A',
    colorName: 'STERLING',
    brand: 'SD',
    category: 'Blackout 100%',
    shadingDegree: '100% Blackout',
    composition: '30% Linen 70% Polyester',
    width: '320 cm',
    weight: '260 Gsm/sq.Mtr',
    fireRetardant: 'NFPA260 / British BS4881 (Upon Request)',
    patternTexture: 'Motif Tenun Abstrak Geometris Modern (Jacquard Matte)',
    roomRecommendation: 'Ruang Tamu Modern, Kamar Tidur Utama, Ruang Kerja / Hotel',
    price: 0,
    unit: 'per meter',
    stockStatus: 'Tersedia',
    imageUrl: '/uploads/NB-07A-STERLING.jpg',
    originalFilename: 'NB-07A-STERLING.jpg',
    driveFileId: '',
    source: 'local',
    imageMeta: {
      width: 768,
      height: 1024,
      sizeBytes: 0,
      mimeType: 'image/jpeg',
    },
    palette: ['#9DA0A2', '#C5C7C8', '#707375', '#DFDFDD'],
    description:
      'Kain gorden koleksi NIGHT BLOCK kode NB-07A warna STERLING dengan motif tenun abstrak abu-abu modern yang artistik dan kemampuan blokir cahaya penuh 100% Blackout. Menggunakan komposisi 30% Linen dan 70% Polyester berkualitas tinggi, lebar kain 320 cm dan berat 260 Gsm/sq.Mtr, ideal untuk tampilan ruang modern berkelas.',
    rawOcrText:
      'Collection: NIGHT BLOCK | Brand: SD | Color: NB-07A STERLING | Shading Degree: 100% Blackout | Composition: 30% Linen 70% Polyester | Width: 320cm | Weight: 260Gsm/sq.Mtr | Fire Retardant NFPA260 British BS4881 Upon Request',
    analysisEngine: 'OCR & Label Reader',
    createdAt: '2026-11-18T14:22:00.000Z',
    updatedAt: '2026-11-18T14:22:00.000Z',
  },
];

function hydrateFileSizes(products) {
  return products.map((item) => {
    if (item.imageUrl && item.imageUrl.startsWith('/uploads/')) {
      const filename = path.basename(item.imageUrl);
      const filePath = path.join(UPLOADS_DIR, filename);
      if (fs.existsSync(filePath)) {
        const stat = fs.statSync(filePath);
        return {
          ...item,
          imageMeta: {
            ...(item.imageMeta || {}),
            sizeBytes: stat.size,
          },
        };
      }
    }
    return item;
  });
}

function syncPublicStaticCatalog(products, settings) {
  try {
    ensureDirs();
    const publicPayload = {
      updatedAt: new Date().toISOString(),
      settings: {
        storeName: settings.storeName,
        tagline: settings.tagline,
        whatsapp: settings.whatsapp,
        address: settings.address,
        googleDriveFolderId: settings.googleDriveFolderId || DEFAULT_GDRIVE_FOLDER_ID,
      },
      products,
    };
    fs.writeFileSync(PUBLIC_CATALOG_FILE, JSON.stringify(publicPayload, null, 2), 'utf8');
  } catch {
    // Ignore on read-only environments
  }
}

function initStorage(forceResetIfOldSchema = true) {
  try {
    ensureDirs();
    if (!fs.existsSync(SETTINGS_FILE)) {
      try { fs.writeFileSync(SETTINGS_FILE, JSON.stringify(DEFAULT_SETTINGS, null, 2), 'utf8'); } catch {}
    }
    let shouldSeed = !fs.existsSync(CATALOG_FILE);
    if (!shouldSeed && forceResetIfOldSchema) {
      try {
        const existing = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
        if (Array.isArray(existing) && existing.length > 0 && !existing[0].code && !existing[0].collection) {
          shouldSeed = true;
        }
      } catch {
        shouldSeed = true;
      }
    }

    if (shouldSeed) {
      const hydrated = hydrateFileSizes(SEED_FABRICS);
      try { fs.writeFileSync(CATALOG_FILE, JSON.stringify(hydrated, null, 2), 'utf8'); } catch {}
      syncPublicStaticCatalog(hydrated, getSettings());
    } else if (!fs.existsSync(PUBLIC_CATALOG_FILE)) {
      syncPublicStaticCatalog(getProducts(), getSettings());
    }
  } catch (err) {
    // Ignore read-only errors on serverless
  }
}

function getSettings() {
  if (inMemorySettings) return inMemorySettings;
  try {
    ensureDirs();
    if (fs.existsSync(SETTINGS_FILE)) {
      const raw = fs.readFileSync(SETTINGS_FILE, 'utf8');
      const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      if (!merged.googleDriveFolderId) merged.googleDriveFolderId = DEFAULT_GDRIVE_FOLDER_ID;
      if (!merged.gasBridgeUrl || merged.gasBridgeUrl === '') {
        merged.gasBridgeUrl = process.env.GAS_BRIDGE_URL || USER_GAS_BRIDGE_URL;
      }
      return merged;
    }
  } catch {}

  try {
    if (fs.existsSync('/tmp/settings.json')) {
      const raw = fs.readFileSync('/tmp/settings.json', 'utf8');
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {}

  return {
    ...DEFAULT_SETTINGS,
    gasBridgeUrl: process.env.GAS_BRIDGE_URL || USER_GAS_BRIDGE_URL,
  };
}

function extractDriveFolderId(input = '') {
  const trimmed = String(input).trim();
  if (!trimmed) return DEFAULT_GDRIVE_FOLDER_ID;
  const match = trimmed.match(/folders\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  return trimmed;
}

function saveSettings(partial) {
  const current = getSettings();
  const next = {
    ...current,
    storeName: typeof partial.storeName === 'string' && partial.storeName.trim() ? partial.storeName.trim() : current.storeName,
    tagline: typeof partial.tagline === 'string' && partial.tagline.trim() ? partial.tagline.trim() : current.tagline,
    whatsapp: typeof partial.whatsapp === 'string' ? partial.whatsapp.replace(/[^\d]/g, '') || current.whatsapp : current.whatsapp,
    address: typeof partial.address === 'string' ? partial.address.trim() : current.address,
    adminPin: typeof partial.adminPin === 'string' && partial.adminPin.trim().length >= 4 ? partial.adminPin.trim() : current.adminPin,
    geminiApiKey: typeof partial.geminiApiKey === 'string' ? partial.geminiApiKey.trim() : current.geminiApiKey,
    googleDriveFolderId:
      typeof partial.googleDriveFolderId === 'string'
        ? extractDriveFolderId(partial.googleDriveFolderId)
        : current.googleDriveFolderId,
    googleDriveApiKey:
      typeof partial.googleDriveApiKey === 'string'
        ? partial.googleDriveApiKey.trim()
        : current.googleDriveApiKey,
    gasBridgeUrl:
      typeof partial.gasBridgeUrl === 'string' && partial.gasBridgeUrl.trim()
        ? partial.gasBridgeUrl.trim()
        : current.gasBridgeUrl || USER_GAS_BRIDGE_URL,
  };

  inMemorySettings = next;

  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf8');
  } catch (err) {
    try {
      fs.writeFileSync('/tmp/settings.json', JSON.stringify(next, null, 2), 'utf8');
    } catch {}
  }
  syncPublicStaticCatalog(getProducts(), next);
  return next;
}

function getPublicSettings() {
  const s = getSettings();
  const isVercel = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION);
  return {
    storeName: s.storeName,
    mainWebsite: s.mainWebsite || 'https://www.gordenmagelang.web.id',
    tagline: s.tagline,
    whatsapp: s.whatsapp,
    address: s.address,
    googleDriveFolderId: s.googleDriveFolderId || DEFAULT_GDRIVE_FOLDER_ID,
    googleDriveFolderUrl: `https://drive.google.com/drive/folders/${s.googleDriveFolderId || DEFAULT_GDRIVE_FOLDER_ID}`,
    hasAiVision: Boolean(s.geminiApiKey && s.geminiApiKey.trim()) || Boolean(process.env.GEMINI_API_KEY),
    hasDriveBridge: Boolean(s.gasBridgeUrl && s.gasBridgeUrl.trim()) || Boolean(process.env.GAS_BRIDGE_URL),
    hasDriveApiKey: Boolean(s.googleDriveApiKey && s.googleDriveApiKey.trim()),
    gasBridgeUrl: s.gasBridgeUrl || USER_GAS_BRIDGE_URL,
    isVercel,
  };
}

function getProducts() {
  if (inMemoryProducts) return inMemoryProducts;
  initStorage();
  try {
    const raw = fs.readFileSync(CATALOG_FILE, 'utf8');
    const items = JSON.parse(raw);
    return hydrateFileSizes(Array.isArray(items) ? items : []);
  } catch {
    try {
      if (fs.existsSync('/tmp/catalog.json')) {
        const items = JSON.parse(fs.readFileSync('/tmp/catalog.json', 'utf8'));
        return hydrateFileSizes(Array.isArray(items) ? items : []);
      }
    } catch {}
    return hydrateFileSizes(SEED_FABRICS);
  }
}

function saveProducts(products) {
  inMemoryProducts = products;
  try {
    ensureDirs();
    const tmpFile = `${CATALOG_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(products, null, 2), 'utf8');
    fs.renameSync(tmpFile, CATALOG_FILE);
    syncPublicStaticCatalog(products, getSettings());
  } catch (err) {
    try {
      fs.writeFileSync('/tmp/catalog.json', JSON.stringify(products, null, 2), 'utf8');
    } catch {}
  }
}

function saveUploadedPhoto(fileObj, codeHint = '') {
  ensureDirs();
  const mime = (fileObj.contentType || '').toLowerCase().split(';')[0].trim();
  let ext = ALLOWED_MIME_MAP[mime];
  if (!ext) {
    const origExt = path.extname(fileObj.filename || '').toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.webp', '.avif'].includes(origExt)) {
      ext = origExt === '.jpeg' ? '.jpg' : origExt;
    } else {
      throw new Error('Format foto tidak didukung. Gunakan JPG, PNG, WEBP, atau AVIF.');
    }
  }

  const baseName = codeHint || path.basename(fileObj.filename || 'kain', path.extname(fileObj.filename || ''));
  const safeSlug = baseName
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36) || 'KAIN';

  const uniqueId = crypto.randomBytes(3).toString('hex');
  const finalName = `${safeSlug}-${Date.now()}-${uniqueId}${ext}`;
  const fullPath = path.join(UPLOADS_DIR, finalName);
  const publicPath = path.join(PUBLIC_UPLOADS_DIR, finalName);

  // Save verbatim original bytes (lossless) to both uploads/ and public/uploads/ (Vercel-ready)
  try {
    fs.writeFileSync(fullPath, fileObj.data);
    fs.writeFileSync(publicPath, fileObj.data);
  } catch (err) {
    try {
      const tmpPath = path.join('/tmp', finalName);
      fs.writeFileSync(tmpPath, fileObj.data);
    } catch {}
  }

  return {
    filename: finalName,
    imageUrl: `/uploads/${finalName}`,
    sizeBytes: fileObj.data.length,
    mimeType: mime || 'image/jpeg',
  };
}

function deleteUploadedPhotoIfCustom(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
  const filename = path.basename(imageUrl);
  if (PROTECTED_SAMPLE_FILES.has(filename)) return;
  for (const dir of [UPLOADS_DIR, PUBLIC_UPLOADS_DIR]) {
    const fullPath = path.join(dir, filename);
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
      } catch {
        // Ignore
      }
    }
  }
}

function getUploadAbsolutePath(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return null;
  const filename = path.basename(imageUrl);
  const p1 = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(p1)) return p1;
  const p2 = path.join(PUBLIC_UPLOADS_DIR, filename);
  return fs.existsSync(p2) ? p2 : null;
}

function computeInvoiceTotals(inv) {
  let subtotal = 0;
  for (const it of Array.isArray(inv.items) ? inv.items : []) {
    subtotal += (Number(it.qty) || 0) * (Number(it.price) || 0);
  }
  const rawDisc = Math.max(0, Number(inv.discount) || 0);
  const discount =
    inv.discountType === 'pct'
      ? Math.round((subtotal * Math.min(rawDisc, 100)) / 100)
      : rawDisc;
  const afterDiscount = Math.max(0, subtotal - discount);
  const rawTax = Math.max(0, Number(inv.tax) || 0);
  const tax =
    inv.taxType === 'rp'
      ? rawTax
      : Math.round((afterDiscount * Math.min(rawTax, 100)) / 100);
  const shipping = Math.max(0, Number(inv.shipping) || 0);
  const otherFee = Math.max(0, Number(inv.otherFee) || 0);
  const grandTotal = Math.max(0, afterDiscount + tax + shipping + otherFee);
  const dp = Math.max(0, Number(inv.dp) || 0);
  const paid = inv.status === 'LUNAS' && dp === 0 ? grandTotal : dp;
  const balance = inv.status === 'LUNAS' ? 0 : Math.max(0, grandTotal - dp);
  return { subtotal, discount, tax, shipping, otherFee, grandTotal, paid, balance };
}

function getInvoices() {
  if (inMemoryInvoices) return inMemoryInvoices;
  try {
    ensureDirs();
    if (fs.existsSync(INVOICES_FILE)) {
      const raw = JSON.parse(fs.readFileSync(INVOICES_FILE, 'utf8'));
      inMemoryInvoices = Array.isArray(raw) ? raw : [];
      return inMemoryInvoices;
    }
  } catch {}
  try {
    if (fs.existsSync('/tmp/invoices.json')) {
      const raw = JSON.parse(fs.readFileSync('/tmp/invoices.json', 'utf8'));
      inMemoryInvoices = Array.isArray(raw) ? raw : [];
      return inMemoryInvoices;
    }
  } catch {}
  inMemoryInvoices = [];
  return inMemoryInvoices;
}

function saveInvoices(list) {
  const safeList = Array.isArray(list) ? list : [];
  inMemoryInvoices = safeList;
  try {
    ensureDirs();
    const tmpFile = `${INVOICES_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(safeList, null, 2), 'utf8');
    fs.renameSync(tmpFile, INVOICES_FILE);
  } catch {
    try {
      fs.writeFileSync('/tmp/invoices.json', JSON.stringify(safeList, null, 2), 'utf8');
    } catch {}
  }
  return safeList;
}

function upsertInvoice(invoice) {
  const list = [...getInvoices()];
  const id = String(invoice.id || invoice.number || `INV-${Date.now()}`).trim();
  const normalized = {
    ...invoice,
    id,
    number: String(invoice.number || id).trim(),
    savedAt: invoice.savedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const idx = list.findIndex((item) => item.id === id);
  if (idx >= 0) {
    list[idx] = normalized;
  } else {
    list.unshift(normalized);
  }
  saveInvoices(list);
  return { invoice: normalized, invoices: list };
}

function deleteInvoice(id) {
  const targetId = String(id || '').trim();
  const list = getInvoices().filter((item) => item.id !== targetId);
  saveInvoices(list);
  return list;
}

function getInvoiceSettings() {
  if (inMemoryInvoiceSettings) return inMemoryInvoiceSettings;
  try {
    ensureDirs();
    if (fs.existsSync(INVOICE_SETTINGS_FILE)) {
      const raw = JSON.parse(fs.readFileSync(INVOICE_SETTINGS_FILE, 'utf8'));
      inMemoryInvoiceSettings = { ...DEFAULT_INVOICE_SETTINGS, ...raw };
      return inMemoryInvoiceSettings;
    }
  } catch {}
  try {
    if (fs.existsSync('/tmp/invoice-settings.json')) {
      const raw = JSON.parse(fs.readFileSync('/tmp/invoice-settings.json', 'utf8'));
      inMemoryInvoiceSettings = { ...DEFAULT_INVOICE_SETTINGS, ...raw };
      return inMemoryInvoiceSettings;
    }
  } catch {}
  return { ...DEFAULT_INVOICE_SETTINGS };
}

function saveInvoiceSettings(partial) {
  const next = { ...getInvoiceSettings(), ...(partial || {}) };
  inMemoryInvoiceSettings = next;
  try {
    ensureDirs();
    fs.writeFileSync(INVOICE_SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    try {
      fs.writeFileSync('/tmp/invoice-settings.json', JSON.stringify(next, null, 2), 'utf8');
    } catch {}
  }
  return next;
}

function getInvoiceCatalog() {
  if (inMemoryInvoiceCatalog) return inMemoryInvoiceCatalog;
  try {
    ensureDirs();
    if (fs.existsSync(INVOICE_CATALOG_FILE)) {
      const raw = JSON.parse(fs.readFileSync(INVOICE_CATALOG_FILE, 'utf8'));
      if (Array.isArray(raw)) {
        inMemoryInvoiceCatalog = raw;
        return inMemoryInvoiceCatalog;
      }
    }
  } catch {}
  try {
    if (fs.existsSync('/tmp/invoice-catalog.json')) {
      const raw = JSON.parse(fs.readFileSync('/tmp/invoice-catalog.json', 'utf8'));
      if (Array.isArray(raw)) {
        inMemoryInvoiceCatalog = raw;
        return inMemoryInvoiceCatalog;
      }
    }
  } catch {}
  return [...DEFAULT_INVOICE_CATALOG];
}

function saveInvoiceCatalog(catalogList) {
  const safeList = Array.isArray(catalogList) ? catalogList : [...DEFAULT_INVOICE_CATALOG];
  inMemoryInvoiceCatalog = safeList;
  try {
    ensureDirs();
    fs.writeFileSync(INVOICE_CATALOG_FILE, JSON.stringify(safeList, null, 2), 'utf8');
  } catch {
    try {
      fs.writeFileSync('/tmp/invoice-catalog.json', JSON.stringify(safeList, null, 2), 'utf8');
    } catch {}
  }
  return safeList;
}

function buildCustomerOrderSummary(invoicesList) {
  const map = new Map();
  for (const inv of Array.isArray(invoicesList) ? invoicesList : []) {
    const rawName = String(inv.customer?.name || '').trim();
    const rawPhone = String(inv.customer?.phone || '').replace(/[^\d]/g, '');
    if (!rawName && !rawPhone) continue;

    const key = rawPhone.length >= 7 ? `phone:${rawPhone}` : `name:${rawName.toLowerCase()}`;
    const totals = computeInvoiceTotals(inv);
    const isBillable = inv.docType !== 'SURAT_JALAN' && inv.docType !== 'PENAWARAN';

    if (!map.has(key)) {
      map.set(key, {
        key,
        name: rawName || 'Pelanggan',
        phone: inv.customer?.phone || '',
        address: inv.customer?.address || '',
        room: inv.customer?.room || '',
        orderCount: 0,
        totalSpent: 0,
        totalPaid: 0,
        totalBalance: 0,
        lastOrderDate: inv.date || inv.savedAt || '',
        lastInvoiceNumber: inv.number || inv.id || '',
      });
    }

    const entry = map.get(key);
    entry.orderCount += 1;
    if (rawName && entry.name === 'Pelanggan') entry.name = rawName;
    if (inv.customer?.phone && !entry.phone) entry.phone = inv.customer.phone;
    if (inv.customer?.address && !entry.address) entry.address = inv.customer.address;
    if (inv.customer?.room && !entry.room) entry.room = inv.customer.room;
    if (isBillable) {
      entry.totalSpent += totals.grandTotal;
      entry.totalPaid += totals.paid;
      entry.totalBalance += totals.balance;
    }
    const curDate = inv.date || inv.savedAt || '';
    if (curDate && curDate > entry.lastOrderDate) {
      entry.lastOrderDate = curDate;
      entry.lastInvoiceNumber = inv.number || inv.id || '';
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    String(b.lastOrderDate || '').localeCompare(String(a.lastOrderDate || ''))
  );
}

module.exports = {
  DEFAULT_GDRIVE_FOLDER_ID,
  UPLOADS_DIR,
  PUBLIC_UPLOADS_DIR,
  initStorage,
  getSettings,
  saveSettings,
  getPublicSettings,
  getProducts,
  saveProducts,
  saveUploadedPhoto,
  deleteUploadedPhotoIfCustom,
  getUploadAbsolutePath,
  getInvoices,
  saveInvoices,
  upsertInvoice,
  deleteInvoice,
  getInvoiceSettings,
  saveInvoiceSettings,
  getInvoiceCatalog,
  saveInvoiceCatalog,
  buildCustomerOrderSummary,
};

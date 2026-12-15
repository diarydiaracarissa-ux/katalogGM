'use strict';

const fs = require('fs');
const path = require('path');
const { DEFAULT_FOLDER_ID, fetchFromGasBridge } = require('../../src/driveService');

function normalizeCatalogData(raw) {
  if (Array.isArray(raw)) return { products: raw, settings: {} };
  if (raw && typeof raw === 'object') {
    return {
      products: Array.isArray(raw.products) ? raw.products : [],
      settings: raw.settings && typeof raw.settings === 'object' ? raw.settings : {},
    };
  }
  return { products: [], settings: {} };
}

function readBundledCatalog() {
  try {
    return normalizeCatalogData(require('../../public/data/catalog.json'));
  } catch {}
  try {
    return normalizeCatalogData(require('../../data/catalog.json'));
  } catch {}
  try {
    const file = path.join(process.cwd(), 'public', 'data', 'catalog.json');
    if (fs.existsSync(file)) {
      return normalizeCatalogData(JSON.parse(fs.readFileSync(file, 'utf8')));
    }
  } catch {
    // ignore
  }
  return { products: [], settings: {} };
}

exports.handler = async (event) => {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  const DEFAULT_BRIDGE_URL = 'https://script.google.com/macros/s/AKfycbxXHr_8hjku8KUjKstMe0NGwQhMRe0fNgq7G-6e05bqRDkFSFtrPHtuGk495NNun65f/exec';
  try {
    const params = event.queryStringParameters || {};
    const bridgeUrl = params.bridgeUrl || process.env.GAS_BRIDGE_URL || DEFAULT_BRIDGE_URL;
    const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID || DEFAULT_FOLDER_ID;
    const bundled = readBundledCatalog();

    let products = bundled.products || [];
    let remoteSettings = {};

    if (bridgeUrl) {
      try {
        const remote = await fetchFromGasBridge(bridgeUrl, 'catalog');
        if (Array.isArray(remote.products) && remote.products.length > 0) {
          const remoteCodes = new Set(remote.products.map((p) => p.code || p.id));
          const unrepeatedBundled = (bundled.products || []).filter((p) => !remoteCodes.has(p.code) && !remoteCodes.has(p.id));
          products = [...remote.products, ...unrepeatedBundled];
        }
        if (remote.settings) remoteSettings = remote.settings;
      } catch (err) {
        console.warn('[Netlify Catalog] Bridge fallback:', err.message);
      }
    }

    const settings = {
      storeName: remoteSettings.storeName || bundled.settings?.storeName || 'Gorden Magelang',
      mainWebsite: remoteSettings.mainWebsite || bundled.settings?.mainWebsite || 'https://www.gordenmagelang.web.id',
      tagline: remoteSettings.tagline || bundled.settings?.tagline || '',
      whatsapp: remoteSettings.whatsapp || bundled.settings?.whatsapp || '6285734103666',
      address: remoteSettings.address || bundled.settings?.address || 'Gorden Magelang — Survey & Ukur Gratis Magelang dan Sekitarnya',
      googleDriveFolderId: remoteSettings.googleDriveFolderId || folderId,
      googleDriveFolderUrl: `https://drive.google.com/drive/folders/${remoteSettings.googleDriveFolderId || folderId}`,
      hasAiVision: Boolean(process.env.GEMINI_API_KEY),
      hasDriveBridge: Boolean(bridgeUrl),
      isVercel: true,
    };

    return { statusCode: 200, headers, body: JSON.stringify({ ok: true, products, settings }) };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ ok: false, error: err.message }) };
  }
};

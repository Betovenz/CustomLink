(() => {
  const STORAGE_KEY = 'customlink_ui_lang';
  const DICT = {
    'แปลงลิงก์': 'Convert Links',
    'จัดการร้านค้า / คุกกี้': 'Stores / Cookies',
    'ร้านค้าและคุกกี้ (Stores & Cookies)': 'Stores & Cookies',
    'เพิ่มร้านค้าใหม่': 'Add New Store',
    'ชื่อเรียกของร้านค้า (Label)': 'Store Label',
    'ตั้งเป็นร้านค้าเริ่มต้นสำหรับแปลงลิงก์': 'Set as default store for link conversion',
    'บันทึกและตรวจสอบร้านค้า': 'Save & Verify Store',
    'รายชื่อร้านค้าที่บันทึกไว้': 'Saved Stores',
    'ยังไม่มีร้านค้าที่บันทึกไว้ — เพิ่มร้านค้าและ Cookie แรกด้านบน': 'No saved stores yet — add your first store above',
    'อัปเดต Cookie': 'Update Cookie',
    'วางค่า Cookie ใหม่:': 'Paste new Cookie:',
    'ยกเลิก': 'Cancel',
    'บันทึกและตรวจสอบ': 'Save & Verify',
    'แปลงลิงก์ Custom Link': 'Shopee Custom Link Converter',
    'เลือกร้าน:': 'Select Store:',
    '⚙ จัดการร้านค้า': '⚙ Manage Stores',
    'ยังไม่มีข้อมูล Cookie ของร้านค้าในระบบ': 'No store cookies configured yet',
    'กรุณาเพิ่มร้านค้าและบันทึก Cookie ก่อน จึงจะสามารถแปลง Custom Link ได้': 'Add a store and save its Cookie before converting links.',
    '1. กำหนดค่า Sub ID (ใส่ได้สูงสุด 5 ค่า - ไม่บังคับ)': '1. Sub ID Parameters (up to 5, optional)',
    '2. ลิงก์สินค้าที่ต้องการแปลง (วางได้หลายลิงก์ บรรทัดละ 1 ลิงก์)': '2. Product Links to Convert (one per line)',
    '0 ลิงก์': '0 links',
    'ตัวอย่างลิงก์': 'Sample Links',
    'ล้าง': 'Clear',
    '🚀 แปลงเป็น Custom Link': '🚀 Convert to Custom Links',
    'รีเซ็ตทั้งหมด': 'Reset All',
    'ผลลัพธ์ Custom Link': 'Conversion Results',
    'สำเร็จ 0': 'Success: 0',
    'ไม่สำเร็จ 0': 'Failed: 0',
    '📋 คัดลอก Short Link ทั้งหมด': '📋 Copy All Short Links',
    'คัดลอก Long Link ทั้งหมด': 'Copy All Long Links',
    '📥 ดาวน์โหลด .txt': '📥 Download .txt',
    'มุมมองรายการละเอียด': 'Detailed View',
    'มุมมองข้อความรวม (พร้อมก็อป)': 'Plain Text View',
    'Short Links ทั้งหมด (1 ลิงก์ต่อ 1 บรรทัด):': 'All Short Links (one per line):',
    '📋 คัดลอกช่องนี้': '📋 Copy Box',
  };
  const PH = {
    'เช่น ร้านหลัก, เพจ Facebook, ทีมงานยิงแอด': 'e.g. Main Store, Facebook Page, Ads Team',
    'วางค่า Cookie ใหม่ที่นี่...': 'Paste new Cookie here...',
    'เช่น fb, tiktok, line': 'e.g. fb, tiktok, line',
    'เช่น page1, groupA': 'e.g. page1, groupA',
    'เช่น campaign1111': 'e.g. campaign1111',
    'เช่น post_01': 'e.g. post_01',
    'เช่น admin_a': 'e.g. admin_a',
  };
  const origT = new WeakMap();
  const origP = new WeakMap();
  let lang = localStorage.getItem(STORAGE_KEY) === 'th' ? 'th' : 'en';

  function applyLang(next) {
    lang = next === 'th' ? 'th' : 'en';
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const tag = n.parentElement?.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE') continue;
      if (!origT.has(n)) origT.set(n, n.nodeValue);
      const raw = origT.get(n);
      const tr = raw.trim();
      if (tr && lang === 'en' && DICT[tr]) n.nodeValue = raw.replace(tr, DICT[tr]);
      else if (lang === 'th') n.nodeValue = raw;
    }
    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
      if (!origP.has(el)) origP.set(el, el.getAttribute('placeholder') || '');
      const raw = origP.get(el);
      el.setAttribute('placeholder', lang === 'en' && PH[raw] ? PH[raw] : raw);
    });
    const th = document.getElementById('cl-lang-th');
    const en = document.getElementById('cl-lang-en');
    if (th && en) {
      th.style.background = lang === 'th' ? '#ee4d2d' : 'transparent';
      th.style.color = lang === 'th' ? '#fff' : '#64748b';
      en.style.background = lang === 'en' ? '#ee4d2d' : 'transparent';
      en.style.color = lang === 'en' ? '#fff' : '#64748b';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('nav, .nav, header');
    if (nav && !document.getElementById('cl-lang-toggle')) {
      const box = document.createElement('div');
      box.id = 'cl-lang-toggle';
      box.style.cssText = 'display:inline-flex;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;padding:2px;gap:2px;margin-left:auto;';
      box.innerHTML =
        '<button type="button" id="cl-lang-th" style="border:none;padding:4px 8px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">TH</button>' +
        '<button type="button" id="cl-lang-en" style="border:none;padding:4px 8px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">ENG</button>';
      nav.appendChild(box);
      document.getElementById('cl-lang-th').addEventListener('click', () => applyLang('th'));
      document.getElementById('cl-lang-en').addEventListener('click', () => applyLang('en'));
    }
    applyLang(lang);
  });
})();

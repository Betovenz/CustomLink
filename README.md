# Shopee Affiliate Custom Link Generator & Multi-store Manager

เว็บแอปพลิเคชันสำหรับแปลงลิงก์สินค้า Shopee เป็น Custom Link พร้อมใส่ Sub ID ได้สูงสุด 5 ค่า (Sub 1 - Sub 5), รองรับการแปลงหลายลิงก์พร้อมกัน และระบบจัดเก็บ Cookie หลายร้านค้า

## 🌟 คุณสมบัติเด่น

1. **หน้าแรก: แปลงลิงก์ Custom Link (`/index.html`)**
   - เลือกร้านค้าที่ต้องการใช้ Cookie เพื่อแปลงลิงก์ได้จาก Dropdown
   - ระบุค่า Sub ID ได้สูงสุด 5 ค่า (`subId1`, `subId2`, `subId3`, `subId4`, `subId5`)
   - วางลิงก์สินค้า Shopee ได้มากกว่า 1 ลิงก์พร้อมกัน (1 ลิงก์ต่อบรรทัด)
   - แสดงผลลัพธ์ทั้ง **Short Link** (`https://s.shopee.co.th/...`) และ **Long Link**
   - ปุ่มคัดลอกสะดวก:
     - 📋 คัดลอก Short Links ทั้งหมด (ในคลิกเดียว)
     - 📋 คัดลอก Long Links ทั้งหมด
     - 📋 คัดลอกแยกเฉพาะลิงก์เดี่ยว
     - 📥 ดาวน์โหลดเป็นไฟล์ `.txt`
   - มีมุมมองข้อความรวม (Bulk Output View) สำหรับคัดลอกไปใช้งานต่อได้ทันที

2. **หน้าสอง: จัดการร้านค้าและ Cookie (`/channels.html`)**
   - บันทึกและจัดการ Cookie ของร้านค้า Shopee Affiliate ได้หลายร้าน
   - เชื่อมต่อและยืนยันตัวตนกับ Shopee อัตโนมัติ (`/api/v3/user/profile`) พร้อมดึง Username และ Affiliate ID
   - เช็คสถานะความถูกต้องของ Cookie (พร้อมใช้งาน / หมดอายุ)
   - แก้ไขชื่อร้านค้า, เปลี่ยนค่า Cookie ใหม่, ตั้งเป็นร้านค้าเริ่มต้น และลบร้านค้าได้
   - รองรับทั้งการเก็บข้อมูลแบบ Local File (`data/stores.json`) โดยไม่ต้องติดตั้งฐานข้อมูลเพิ่ม หรือจะต่อกับ MongoDB Atlas ผ่าน `MONGODB_URI` ก็ได้

---

## 🚀 วิธีเริ่มต้นใช้งาน

### 1. ติดตั้ง Dependencies
```bash
npm install
```

### 2. รันแอปพลิเคชัน
```bash
npm start
```
หรือรันแบบ watch mode สำหรับการพัฒนา:
```bash
npm run dev
```

### 3. เปิดเบราว์เซอร์
เข้าใช้งานได้ที่: **[http://localhost:4173](http://localhost:4173)**
- หน้าแรก (แปลงลิงก์): `http://localhost:4173/index.html`
- หน้าสอง (จัดการร้านค้าและ Cookie): `http://localhost:4173/channels.html`

---

## 🔑 วิธีการคัดลอก Cookie จาก Shopee Affiliate

1. เปิดเบราว์เซอร์แล้วเข้าสู่ระบบที่ [affiliate.shopee.co.th](https://affiliate.shopee.co.th)
2. กด `F12` (หรือคลิกขวาเลือก Inspect) เพื่อเปิด Developer Tools
3. ไปที่แท็บ **Network**
4. กดรีเฟรชหน้าเว็บ หรือคลิกเมนูใดเมนูหนึ่งใน Shopee Affiliate
5. คลิกที่ Request ใดก็ได้ที่ส่งไปยัง `affiliate.shopee.co.th`
6. ในแท็บ **Headers** เลื่อนลงมาที่หัวข้อ **Request Headers**
7. คัดลอกค่าทั้งหมดในบรรทัด **`cookie:`**
8. นำมาวางในหน้า "จัดการร้านค้า / คุกกี้" ของแอป

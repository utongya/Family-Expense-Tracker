# บ้านอุ่นใจ - Family Expense Tracker

## ภาพรวม

แอปพลิเคชันสำหรับจัดการรายจ่าย งบประมาณ และสมาชิกในครอบครัว ด้วยภาษาไทยและหน้าจอแบบ responsive

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Recharts
- Supabase
  - Supabase Auth
  - PostgreSQL
  - Row Level Security
- Lucide React
- Supabase SSR

---

## โครงสร้างโฟลเดอร์สำคัญ

```text
src/
├── app/
│   ├── page.tsx                 Server Component ของ Dashboard
│   ├── auth/page.tsx            หน้าเข้าสู่ระบบและสมัครสมาชิก
│   ├── auth/callback/route.ts   Callback สำหรับ Google OAuth
│   ├── auth/set-password/       หน้าตั้งรหัสผ่าน
│   └── api/
│       ├── invite/route.ts      เชิญสมาชิกครอบครัว
│       └── members/remove/      นำสมาชิกออก
├── components/
│   └── dashboard.tsx            UI และ business logic หลัก
├── lib/
│   ├── types.ts                 ประเภทข้อมูลทั้งหมด
│   ├── demo-data.ts             ข้อมูลตัวอย่าง
│   └── supabase/
│       ├── server.ts            Supabase สำหรับ Server
│       ├── client.ts            Supabase สำหรับ Browser
│       └── password-link.ts     ตรวจสอบลิงก์ตั้งรหัสผ่าน
└── supabase/
    └── migrations/              Database schema และ RLS policies
```

---

## Flow การโหลดข้อมูล

1. ผู้ใช้เปิด `/`
2. `src/app/page.tsx` ตรวจสอบว่าตั้งค่า Supabase หรือไม่
3. อ่าน Supabase session และโปรไฟล์ผู้ใช้
4. หากไม่เข้าสู่ระบบหรือยังไม่ได้ตั้งค่า Supabase:
   - เปิดโหมด Demo
   - การเปลี่ยนแปลงอยู่เฉพาะในหน่วยความจำของ browser
5. หากเข้าสู่ระบบ:
   - ดึงข้อมูลครอบครัวและสมาชิก
   - ดึงหมวดหมู่รายจ่าย
   - ดึงงบประมาณย้อนหลัง 12 เดือน
   - ดึงรายจ่ายย้อนหลัง 30 วันและของเดือนปัจจุบัน
6. สร้าง `initialData` และ `initialSummary`
7. ส่งข้อมูลไปยัง Dashboard client component

---

## Dashboard Pages

Dashboard มีหน้าหลัก 4 หน้า:

| หน้า | หน้าที่ |
|---|---|
| ภาพรวม | สรุปยอดรายจ่าย กราฟรายวันหรือรายเดือน Pie chart และรายการล่าสุด |
| รายการใช้จ่าย | เพิ่ม แก้ไข ลบ ค้นหา และดูรายการรายจ่าย |
| งบประมาณ | ตั้งงบรายหมวด จัดการหมวดหมู่ |
| ตั้งค่า | เชิญสมาชิก เปลี่ยนบทบาท นำสมาชิกออก และออกจากระบบ |

การสลับหน้าใช้ `activePage` เป็น client state ไม่มีการ reload หน้า

---

## Authentication Flow

รองรับ:

- Email/password login
- Email/password signup
- Google OAuth
- Password recovery
- ตั้งรหัสผ่านครั้งแรกสำหรับสมาชิกที่ถูกเชิญ

### สร้างบัญชีใหม่

1. ผู้ใช้กรอกชื่อผู้ใช้ ชื่อครอบครัว อีเมล และรหัสผ่าน
2. Supabase Auth สร้าง auth user
3. Database trigger `handle_new_user()` ทำงาน
4. ระบบสร้าง family
5. สร้าง users profile ของผู้ใช้
6. กำหนด role แรกเป็น `admin`
7. เพิ่มหมวดหมู่เริ่มต้นให้ครอบครัว

หลังสมัครหรือ login สำเร็จ ระบบ reload dashboard ด้วย session ใหม่

### เชิญสมาชิก

1. Admin เรียก `/api/invite`
2. API ตรวจสอบว่าผู้เชิญเป็น admin
3. บันทึกข้อมูลลง `family_invites`
4. ใช้ Supabase Admin API ส่ง invitation email
5. สมาชิกเปิดลิงก์และตั้งรหัสผ่าน
6. Database trigger เพิ่มสมาชิกเข้าสู่ครอบครัวเดิมตาม invitation และลบคำเชิญ

---

## Database Structure

Database schema อยู่ใน `supabase/migrations/`

| Table | หน้าที่ |
|---|---|
| `families` | ข้อมูลครอบครัว |
| `users` | โปรไฟล์สมาชิก role และครอบครัวที่สังกัด |
| `categories` | หมวดหมู่รายจ่ายของแต่ละครอบครัว |
| `budgets` | งบประมาณรายหมวดรายเดือน |
| `expenses` | รายจ่าย หมวดหมู่ ผู้สร้าง และวันที่ |
| `family_invites` | รายชื่อและ role ของสมาชิกที่รอเข้าร่วม |

ข้อมูลของครอบครัวต่างๆ ถูกแยกด้วย `family_id`

---

## Roles และสิทธิ์

### Admin

- เพิ่ม แก้ไข และลบหมวดหมู่
- ตั้งงบประมาณ
- เชิญหรือนำสมาชิกออก
- เปลี่ยน role สมาชิก
- แก้ไขหรือลบรายจ่ายทุกรายการในครอบครัว

### Member

- ดูข้อมูลครอบครัว
- เพิ่มรายจ่ายของตนเอง
- แก้ไขรายจ่ายของตนเองตาม UI
- ลบรายจ่ายของตนเอง

การควบคุมสิทธิ์มีทั้งฝั่ง UI และ PostgreSQL RLS policy

---

## Logic รายจ่าย

- เก็บจำนวนเงินใน PostgreSQL column `numeric`
- รายจ่ายเชื่อมกับ:
  - ครอบครัว
  - หมวดหมู่
  - สมาชิกผู้บันทึก
  - วันที่รายจ่าย
- Admin สามารถแก้ไขหรือลบรายการของสมาชิกคนอื่น
- Member สามารถลบหรือแก้ไขเฉพาะรายการของตนเอง
- การบันทึกและแก้ไขทำผ่าน browser Supabase client
- การอัปเดตข้อมูลบนหน้าจอทำกับ React state ภายหลัง database operation สำเร็จ

---

## Logic งบประมาณ

งบประมาณเก็บในรูป:

```text
family_id + category_id + period_month + amount
```

ลักษณะสำคัญ:

- งบแยกตามครอบครัว หมวดหมู่ และเดือน
- การบันทึกใช้ `upsert` เพื่ออัปเดตงบเดิมใน category และเดือนเดียวกัน
- เมื่อขึ้นเดือนใหม่ ค่าเดือนก่อนหน้าไม่ถูกใช้เป็นงบเดือนใหม่โดยอัตโนมัติ
- ถ้าเดือนใหม่ยังไม่มีงบ ระบบแสดง `ยังไม่ได้ตั้งงบ`
- สามารถตั้งงบเดิมหลายเดือนและดูเป็นประวัติได้

### สถานะงบประมาณ

คำนวณจาก:

```text
ใช้ไป / งบประมาณ x 100
```

- `< 80%` - ตามแผน
- `80% ถึง 99%` - ใกล้เกินงบ
- `>= 100%` - เกินงบแล้ว

---

## Logic การจัดการสมาชิก

ระบบไม่ลบประวัติรายจ่ายเมื่อนำสมาชิกออก:

1. เก็บ `removed_at`
2. เก็บ `removed_by`
3. ปิดบัญชี Supabase Auth
4. รายจ่ายเก็บ `user_id` เดิมไว้
5. หน้ารายงานแสดงชื่อเป็น `อดีตสมาชิก`

Admin ไม่สามารถนำตัวเองออกได้

---

## Demo Mode

- ใช้ข้อมูลจาก `src/lib/demo-data.ts`
- ไม่มีการเชื่อม Supabase
- การเพิ่ม แก้ไข และลบข้อมูลทำกับใน-memory state
- แสดงข้อความว่าเป็นโหมดตัวอย่าง
- ผู้ใช้สามารถกดเข้าสู่ระบบเพื่อออกจาก Demo mode

---

## API Routes

### `/api/invite`

- ตรวจสอบ session
- ตรวจสอบว่าผู้เรียกเป็น family admin
- สร้าง invitation ในฐานข้อมูล
- ส่ง invitation email
- Rollback invitation หากส่งอีเมลไม่สำเร็จ

### `/api/members/remove`

- ตรวจสอบ session และ admin role
- ป้องกัน admin ลบตัวเอง
- ตรวจสอบว่าสมาชิกอยู่ในครอบครัวเดียวกัน
- ทำ soft removal ในตาราง users
- Ban Supabase Auth account ของสมาชิก
- Rollback `removed_at` หากปิดบัญชีไม่สำเร็จ

---

## Database Security

- เปิด RLS สำหรับตารางที่เก็บข้อมูลครอบครัว
- ใช้ `current_family_id()` เพื่อจำกัดข้อมูลแยกตามครอบครัว
- ใช้ `is_family_admin()` เพื่อแยกสิทธิ์ admin
- รายจ่ายมี policy สำหรับการเพิ่ม แก้ไข และลบตาม role
- งบประมาณ หมวดหมู่ และคำเชิญมีสิทธิ์จัดการเฉพาะ admin

---

## จุดสำคัญของโค้ด

- `src/components/dashboard.tsx`
  - Component หลักขนาดใหญ่
  - รวม navigation
  - รวม state ทั้งหมดของ Dashboard
  - รวม CRUD รายจ่าย งบประมาณ หมวดหมู่ และสมาชิก
- `src/app/page.tsx`
  - Server-side initial data loading
  - สร้าง dashboard summary
  - ตรวจสอบ auth และ family profile
- `src/lib/types.ts`
  - กำหนด dashboard data types
- `src/lib/demo-data.ts`
  - ข้อมูลจำลองทั้งหมด
- `supabase/migrations/`
  - Database schema
  - Authentication trigger
  - RLS และ family authorization

---

## คำสั่งพื้นฐาน

```bash
npm install
npm run dev
npm run lint
npx tsc --noEmit
npm run build
node --experimental-strip-types --test tests/password-link.test.mjs
```

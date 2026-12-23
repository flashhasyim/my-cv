import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Akun admin pertama (dibuat/diperbarui dari env).
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('ADMIN_EMAIL dan ADMIN_PASSWORD wajib diisi');
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.adminUser.upsert({
    where: { email },
    update: { passwordHash },
    create: { email, passwordHash },
  });

  await prisma.profile.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: 'Nur Hasyim Harianto',
      titleEn: 'Software Engineer',
      titleId: 'Software Engineer',
      summaryEn:
        'Software Engineer with 8+ years of experience building and maintaining web applications, REST APIs, and enterprise systems. Strong backend foundation in Node.js, Laravel, and SQL/NoSQL databases, with hands-on work across accounting, expense management, purchasing, logistics, and e-commerce. Recently focused on AI-powered customer service (LLM + WhatsApp), geospatial AIS vessel-tracking systems, and end-to-end delivery of full-stack products, from architecture and cost analysis to server deployment.',
      summaryId:
        'Software Engineer dengan pengalaman 8+ tahun membangun dan memelihara aplikasi web, REST API, dan sistem enterprise. Fondasi backend yang kuat pada Node.js, Laravel, serta database SQL/NoSQL, dengan pengalaman langsung di bidang akuntansi, manajemen biaya, pembelian, logistik, dan e-commerce. Belakangan berfokus pada layanan pelanggan berbasis AI (LLM + WhatsApp), sistem pelacakan kapal AIS geospasial, dan pengerjaan produk full-stack dari ujung ke ujung, mulai dari arsitektur dan analisis biaya hingga deployment server.',
      location: 'Surabaya, Indonesia',
      phone: '+62 853-3487-6348',
      email: 'hasyimharianto@gmail.com',
      linkedin: 'https://www.linkedin.com/in/hasyim-harianto-11071995',
      interestsEn: ['AI/LLM Tooling', 'Hiking'],
      interestsId: ['Tooling AI/LLM', 'Mendaki gunung'],
    },
  });

  // Data berikut hanya di-seed saat tabel masih kosong, supaya edit dari panel admin tidak tertimpa.
  if ((await prisma.experience.count()) === 0) {
    await prisma.experience.createMany({
      data: [
        {
          company: 'PT AZLogistik Dot Com',
          roleEn: 'Backend Engineer',
          roleId: 'Backend Engineer',
          startYear: 2023,
          endYear: null,
          order: 1,
          bulletsEn: [
            'Built secure, high-performance REST APIs powering web and mobile applications.',
            'Integrated e-commerce payments through Midtrans and BCA QRIS.',
            'Synced online-shop cash-flow data into Odoo Finance via Odoo RPC.',
            'Developed Silvy, an AI customer service agent for MuatParts on WhatsApp Cloud API, Mekari Omnichannel, and DeepSeek LLM (via BytePlus).',
            'Led a cost and architecture review of Silvy: found product-catalog HTML made up ~82% of input tokens and drafted a phased optimization roadmap (HTML stripping, tool use via product API, handover summaries).',
            'Built and optimized the muatparts PLUS storefront (Next.js), including SEO and tracking of Google-sourced transactions.',
            'Collaborated with cross-functional teams on system reliability, scalability, and security.',
          ],
          bulletsId: [
            'Membangun REST API yang aman dan berperforma tinggi untuk aplikasi web dan mobile.',
            'Mengintegrasikan pembayaran e-commerce melalui Midtrans dan BCA QRIS.',
            'Menyinkronkan data arus kas toko online ke Odoo Finance melalui Odoo RPC.',
            'Mengembangkan Silvy, agen customer service berbasis AI untuk MuatParts di WhatsApp Cloud API, Mekari Omnichannel, dan LLM DeepSeek (via BytePlus).',
            'Memimpin review biaya dan arsitektur Silvy: menemukan HTML katalog produk menyumbang ~82% token input dan menyusun roadmap optimasi bertahap (menghapus HTML, tool use lewat API produk, ringkasan handover).',
            'Membangun dan mengoptimalkan storefront muatparts PLUS (Next.js), termasuk SEO dan pelacakan transaksi yang berasal dari Google.',
            'Berkolaborasi dengan tim lintas fungsi untuk keandalan, skalabilitas, dan keamanan sistem.',
          ],
        },
        {
          company: 'CV SA Solusi',
          roleEn: 'Software Engineer',
          roleId: 'Software Engineer',
          startYear: 2018,
          endYear: 2023,
          order: 2,
          bulletsEn: [
            'Anchor person for development and maintenance of AOC (Accounting on Cloud).',
            'Core developer of EEM (Employee Expense Management).',
            'Contributed to e-PO (Electronic Purchase Order) web application.',
            'Delivered optimization, bug fixes, and feature enhancements for enterprise clients.',
          ],
          bulletsId: [
            'Penanggung jawab utama pengembangan dan pemeliharaan AOC (Accounting on Cloud).',
            'Developer inti EEM (Employee Expense Management).',
            'Berkontribusi pada aplikasi web e-PO (Electronic Purchase Order).',
            'Menghasilkan optimasi, perbaikan bug, dan peningkatan fitur untuk klien enterprise.',
          ],
        },
        {
          company: 'CV Indev Enterprise',
          roleEn: 'Backend Engineer (Remote, Part-time)',
          roleId: 'Backend Engineer (Remote, Paruh Waktu)',
          startYear: 2019,
          endYear: 2020,
          order: 3,
          bulletsEn: [
            'Developed backend services for the Initukang application.',
            'Designed and implemented APIs for web and mobile clients.',
            'Maintained code quality, security, and maintainability.',
          ],
          bulletsId: [
            'Mengembangkan layanan backend untuk aplikasi Initukang.',
            'Merancang dan mengimplementasikan API untuk klien web dan mobile.',
            'Menjaga kualitas kode, keamanan, dan kemudahan pemeliharaan.',
          ],
        },
      ],
    });
  }

  if ((await prisma.education.count()) === 0) {
    await prisma.education.create({
      data: {
        institution: 'UPN Veteran Jawa Timur',
        degreeEn: 'Bachelor of Informatics Engineering',
        degreeId: 'Sarjana Teknik Informatika',
        startYear: 2013,
        endYear: 2018,
      },
    });
  }

  if ((await prisma.skillGroup.count()) === 0) {
    await prisma.skillGroup.createMany({
      data: [
        { order: 1, nameEn: 'Backend', nameId: 'Backend', items: ['Node.js (Express.js)', 'Laravel (PHP)', 'REST API design'] },
        { order: 2, nameEn: 'Frontend', nameId: 'Frontend', items: ['Next.js', 'React', 'HTML', 'CSS', 'jQuery'] },
        { order: 3, nameEn: 'Databases', nameId: 'Database', items: ['PostgreSQL', 'Microsoft SQL Server', 'MongoDB (incl. geospatial queries)'] },
        { order: 4, nameEn: 'AI & Messaging', nameId: 'AI & Messaging', items: ['LLM integration (DeepSeek via BytePlus)', 'WhatsApp Cloud API', 'Mekari Omnichannel', 'Prompt/token cost optimization'] },
        { order: 5, nameEn: 'API & Integration', nameId: 'API & Integrasi', items: ['REST API', 'Payment Gateway (Midtrans, BCA QRIS)', 'Odoo RPC'] },
        { order: 6, nameEn: 'DevOps', nameId: 'DevOps', items: ['Linux (Ubuntu)', 'Nginx', 'DigitalOcean VPS', 'Server hardening (SSH keys, UFW, fail2ban)', 'Docker', 'WSL2'] },
        { order: 7, nameEn: 'Tools & Concepts', nameId: 'Tools & Konsep', items: ['Software Development Lifecycle', 'System Maintenance', 'Performance Optimization', 'SEO for web apps'] },
      ],
    });
  }

  if ((await prisma.project.count()) === 0) {
    await prisma.project.createMany({
      data: [
        {
          order: 1,
          titleEn: 'AISITS — AIS Vessel Tracking System',
          titleId: 'AISITS — Sistem Pelacakan Kapal AIS',
          techs: ['MongoDB', 'Node.js', 'Geospatial'],
          url: 'https://aisits-phe.rams.co.id',
          screenshots: [
            '/projects/aisits/detail-kapal.webp',
            '/projects/aisits/peta.webp',
            '/projects/aisits/alert.webp',
            '/projects/aisits/cuaca-maritim.webp',
          ],
          bulletsEn: [
            'Built a web application for monitoring vessel movement from AIS data, backed by MongoDB, deployed at aisits-phe.rams.co.id.',
            'Performed geospatial traffic analysis of the Lombok Strait Traffic Separation Scheme, classifying north–south transits from crossing traffic using MultiPolygon queries.',
          ],
          bulletsId: [
            'Membangun aplikasi web untuk memantau pergerakan kapal dari data AIS dengan MongoDB, di-deploy di aisits-phe.rams.co.id.',
            'Melakukan analisis lalu lintas geospasial pada Traffic Separation Scheme Selat Lombok, membedakan transit utara–selatan dari lalu lintas yang menyeberang menggunakan query MultiPolygon.',
          ],
        },
        {
          order: 2,
          titleEn: 'Infrastructure',
          titleId: 'Infrastruktur',
          techs: ['DigitalOcean', 'Nginx', 'MongoDB', 'UFW', 'fail2ban'],
          bulletsEn: [
            'Manage DigitalOcean VPS hosting multiple Node.js apps with Nginx and MongoDB; hardened servers with key-based SSH, UFW, and fail2ban.',
          ],
          bulletsId: [
            'Mengelola VPS DigitalOcean yang menjalankan beberapa aplikasi Node.js dengan Nginx dan MongoDB; memperkuat keamanan server dengan SSH berbasis key, UFW, dan fail2ban.',
          ],
        },
        {
          order: 3,
          titleEn: 'AI Customer Service Agent & Chat Dashboard',
          titleId: 'AI Customer Service Agent & Dashboard Chat',
          techs: [
            'LLM',
            'WhatsApp',
            'Mekari Qontak',
          ],
          bulletsEn: [
            'AI customer service agent for MuatParts on WhatsApp that answers price and product questions using catalog data and versioned playbooks.',
            'Dashboard for monitoring response time, agent workload, sales funnel, and AI-labelled conversations, with a shared inbox and follow-up reminders.',
          ],
          bulletsId: [
            'AI customer service agent MuatParts di WhatsApp yang menjawab pertanyaan harga dan produk berdasarkan data katalog dan playbook berversi.',
            'Dashboard untuk memantau kecepatan respons, beban agent, funnel penjualan, dan percakapan berlabel AI, lengkap dengan inbox bersama dan pengingat follow-up.',
          ],
          screenshots: [
            '/projects/cs-agent/inbox.webp',
            '/projects/cs-agent/ringkasan.webp',
            '/projects/cs-agent/analisa-ai.webp',
            '/projects/cs-agent/antrian.webp',
            '/projects/cs-agent/daftar-room.webp',
            '/projects/cs-agent/playbook.webp',
            '/projects/cs-agent/kalender-pengingat.webp',
          ],
        },
        {
          order: 4,
          titleEn: 'muatmuat & MuatParts E-commerce',
          titleId: 'E-commerce muatmuat & MuatParts',
          techs: [
            'Next.js',
            'REST API',
            'Midtrans',
            'BCA QRIS',
          ],
          bulletsEn: [
            'REST APIs and payment integration for the muatmuat logistics and spare-parts marketplace.',
            'Built and optimized the muatparts PLUS storefront with Next.js, including SEO.',
          ],
          bulletsId: [
            'REST API dan integrasi pembayaran untuk marketplace logistik dan suku cadang muatmuat.',
            'Membangun dan mengoptimalkan storefront muatparts PLUS dengan Next.js, termasuk SEO.',
          ],
          screenshots: [
            '/projects/muatmuat/muatparts-plus.webp',
            '/projects/muatmuat/muatparts.webp',
            '/projects/muatmuat/muatmuat.webp',
          ],
        },
      ],
    });
  }

  if ((await prisma.language.count()) === 0) {
    await prisma.language.createMany({
      data: [
        { order: 1, nameEn: 'Indonesian', nameId: 'Bahasa Indonesia', levelEn: 'Native', levelId: 'Bahasa ibu' },
        { order: 2, nameEn: 'English', nameId: 'Bahasa Inggris', levelEn: 'Professional Working Proficiency', levelId: 'Kemampuan kerja profesional' },
      ],
    });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

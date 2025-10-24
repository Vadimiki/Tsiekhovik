import { db } from "./db";
import { machinery, news, users } from "@shared/schema";
import { hashPassword } from "./auth";

async function seed() {
  console.log("Seeding database...");

  // Check if data already exists
  const existingMachinery = await db.select().from(machinery).limit(1);
  if (existingMachinery.length > 0) {
    console.log("Database already seeded, skipping...");
    return;
  }

  // Create default admin user
  const hashedPassword = await hashPassword("admin123");
  await db.insert(users).values({
    username: "admin",
    password: hashedPassword,
    role: "admin",
  });
  console.log("Created default admin user (username: admin, password: admin123)");

  // Seed machinery
  const sampleMachinery = [
    {
      name: "Фрезерный станок с ЧПУ 3040",
      category: "ДЕРЕВООБРАБАТЫВАЮЩИЕ СТАНКИ",
      description: "Компактный фрезерный станок с ЧПУ для обработки дерева, пластика и легких металлов. Идеален для малого бизнеса и мастерских.",
      specifications: JSON.stringify({
        "Рабочая область": "300x400x50 мм",
        "Мощность шпинделя": "800 Вт",
        "Точность": "0.05 мм",
        "Интерфейс": "USB, Mach3",
      }),
      rating: 5,
      price: 125000,
      images: [
        "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1581092918484-8313e7e44c53?w=800&auto=format&fit=crop",
      ],
      videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    },
    {
      name: "Токарный станок 1К62",
      category: "СТАНКИ ДЛЯ МЕТАЛЛООБРАБОТКИ",
      description: "Универсальный токарный станок для обработки металлов. Высокая точность и надежность.",
      specifications: JSON.stringify({
        "Расстояние между центрами": "1000 мм",
        "Диаметр обработки": "400 мм",
        "Мощность": "4 кВт",
        "Количество скоростей": "22",
      }),
      rating: 4,
      price: 450000,
      images: [
        "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&auto=format&fit=crop",
      ],
    },
    {
      name: "Лазерный гравер CO2 60W",
      category: "ЛАЗЕРНЫЕ СТАНКИ",
      description: "Профессиональный лазерный гравер для резки и гравировки дерева, акрила, кожи, ткани.",
      specifications: JSON.stringify({
        "Мощность лазера": "60 Вт",
        "Рабочая область": "600x400 мм",
        "Скорость резки": "до 500 мм/с",
        "Программное обеспечение": "RDWorks, LaserCAD",
      }),
      rating: 5,
      price: 280000,
      images: [
        "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1581092335397-9583eb92d232?w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1581093458791-9d42e3c2c2e1?w=800&auto=format&fit=crop",
      ],
    },
    {
      name: "Ленточная пила для мяса",
      category: "ЛЕНТОЧНО-ПИЛЬНЫЕ СТАНКИ ДЛЯ МЯСА И РЫБЫ",
      description: "Промышленная ленточная пила для разделки мяса и рыбы. Нержавеющая сталь.",
      specifications: JSON.stringify({
        "Высота реза": "250 мм",
        "Длина полотна": "2210 мм",
        "Мощность": "1.5 кВт",
        "Материал": "Нержавеющая сталь AISI 304",
      }),
      rating: 4,
      price: 95000,
      images: [
        "https://images.unsplash.com/photo-1599629954294-8c3566cc4563?w=800&auto=format&fit=crop",
      ],
    },
    {
      name: "Форматно-раскроечный станок",
      category: "СТАНКИ ДЛЯ ПРОИЗВОДСТВА МЕБЕЛИ",
      description: "Профессиональный форматно-раскроечный станок для производства мебели. Высокая точность раскроя.",
      specifications: JSON.stringify({
        "Длина реза": "3200 мм",
        "Высота пропила": "120 мм",
        "Мощность основного двигателя": "5.5 кВт",
        "Диаметр пилы": "350 мм",
      }),
      rating: 5,
      price: 620000,
      images: [
        "https://images.unsplash.com/photo-1504148455328-c376907d081c?w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&auto=format&fit=crop",
      ],
    },
    {
      name: "Покрасочная камера SPK-8",
      category: "ПОКРАСОЧНЫЕ КАМЕРЫ",
      description: "Профессиональная покрасочная камера с системой фильтрации и освещением.",
      specifications: JSON.stringify({
        "Размеры камеры": "8x4x3 м",
        "Мощность вентилятора": "7.5 кВт",
        "Освещение": "8x40 Вт",
        "Система фильтрации": "Трехступенчатая",
      }),
      rating: 4,
      price: 890000,
      images: [
        "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=800&auto=format&fit=crop",
      ],
    },
  ];

  await db.insert(machinery).values(sampleMachinery);
  console.log(`Inserted ${sampleMachinery.length} machinery items`);

  // Seed news
  const sampleNews = [
    {
      title: "Новое поступление станков с ЧПУ",
      content: "В наш каталог добавлены новые модели фрезерных и токарных станков с ЧПУ последнего поколения. Повышенная точность, надежность и производительность. Специальные цены на первую партию!",
    },
    {
      title: "Скидки на лазерное оборудование до 15%",
      content: "Только в этом месяце - специальные условия на лазерные граверы и резаки. Скидки до 15% на весь ассортимент лазерного оборудования. Успейте оформить заказ!",
    },
    {
      title: "Запуск нового производства",
      content: "Цеховик расширяет производственные мощности. Новый цех по производству деревообрабатывающего оборудования позволит нам предложить еще более выгодные цены нашим клиентам.",
    },
  ];

  await db.insert(news).values(sampleNews);
  console.log(`Inserted ${sampleNews.length} news items`);

  console.log("Seeding complete!");
}

seed()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });

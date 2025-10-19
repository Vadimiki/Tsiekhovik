import { db } from './db';
import { categoriesTable } from '@shared/schema';
import { sql } from 'drizzle-orm';

export async function ensureCategoriesExist() {
  try {
    // Check if categories exist
    const count = await db.execute(sql`SELECT COUNT(*) as count FROM ${categoriesTable}`);
    const categoryCount = Number(count.rows[0].count);
    
    if (categoryCount >= 69) {
      console.log(`✅ Categories already exist (${categoryCount} found)`);
      return;
    }
    
    console.log(`⚠️  Only ${categoryCount} categories found. Seeding production database...`);
    
    // Add sort_order column if it doesn't exist
    await db.execute(sql`
      ALTER TABLE categories 
      ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0
    `);
    
    // Delete existing categories if any
    if (categoryCount > 0) {
      await db.execute(sql`DELETE FROM ${categoriesTable}`);
    }
    
    // Insert all 69 categories
    console.log('Inserting categories...');
    
    // Main categories
    await db.execute(sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('cehovik', 'Цеховик', 'cehovik', NULL, 1),
      ('cst', 'ЦСТ', 'cst', NULL, 2),
      ('woodtec', 'WoodTec', 'woodtec', NULL, 3),
      ('metaltec', 'MetalTec', 'metaltec', NULL, 4),
      ('ironmac', 'IRONMAC', 'ironmac', NULL, 5)
    `);
    
    // Цеховик subcategories
    await db.execute(sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('cehovik-mebel', 'Станки для производства мебели', 'stanki-dlya-proizvodstva-mebeli', 'cehovik', 0),
      ('cehovik-brevno', 'Станки для лесопиления и обработки бревна', 'stanki-dlya-lesopilenia-i-obrabotki-brevna', 'cehovik', 0),
      ('cehovik-derevo', 'Деревообрабатывающие станки', 'derevoobrabatyvayushchie-stanki', 'cehovik', 0),
      ('cehovik-metal', 'Станки для металлообработки', 'stanki-dlya-metalloobrabotki', 'cehovik', 0),
      ('cehovik-baget', 'Оборудование для производства багета и рамочных фасадов', 'oborudovanie-dlya-proizvodstva-bageta', 'cehovik', 0),
      ('cehovik-laser', 'Лазерные станки', 'lazernye-stanki', 'cehovik', 0),
      ('cehovik-meat', 'Ленточно-пильные станки для мяса и рыбы', 'lentochno-pilnye-stanki-myaso', 'cehovik', 0),
      ('cehovik-production', 'Наше производство', 'nashe-proizvodstvo', 'cehovik', 0),
      ('cehovik-paint', 'Покрасочные камеры', 'pokrasochnye-kamery', 'cehovik', 0),
      ('cehovik-stone', 'Станки по камню с ЧПУ', 'stanki-po-kamnyu-s-chpu', 'cehovik', 0),
      ('cehovik-plasma', 'Станки для плазменной резки с ЧПУ', 'stanki-dlya-plazmennoy-rezki', 'cehovik', 0),
      ('cehovik-chair', 'Станки для производства стульев и столов', 'stanki-dlya-proizvodstva-stulev', 'cehovik', 0),
      ('cehovik-carton', 'Станки с ЧПУ для обработки картона, кожи, тканевых материалов, поролона и вспененного ПВХ', 'stanki-chpu-karton-kozha', 'cehovik', 0),
      ('cehovik-marker', 'Лазерные маркировщики', 'lazernye-markirovshchiki', 'cehovik', 0),
      ('cehovik-dust', 'Пылеулавливающие агрегаты', 'pyleulav livayushchie-agregaty', 'cehovik', 0),
      ('cehovik-pogruzchik', 'Вилочные погрузчики', 'vilochnye-pogruzchiki', 'cehovik', 0),
      ('cehovik-compressor', 'Компрессоры, осушители, ресиверы', 'kompressory-osushiteli-resivery', 'cehovik', 0),
      ('cehovik-instrument', 'Режущий инструмент и комплектующие', 'rezhushchiy-instrument', 'cehovik', 0),
      ('cehovik-zapchasti', 'Запчасти и комплектующие', 'zapchasti-i-komplektuyushchie', 'cehovik', 0),
      ('cehovik-used', 'Станки б/у', 'stanki-bu', 'cehovik', 0)
    `);
    
    // ЦСТ subcategories
    await db.execute(sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('cst-format', 'Форматно-раскроечные станки и центры', 'formatno-raskroechnye-stanki', 'cst', 0),
      ('cst-kromka', 'Кромкооблицовочные станки', 'kromkooblitsovochnye-stanki', 'cst', 0),
      ('cst-sverlenie', 'Сверлильно-присадочные станки', 'sverlilno-prisadochnye-stanki', 'cst', 0),
      ('cst-center', 'Обрабатывающие центры', 'obrabatyvayushchie-tsentry', 'cst', 0),
      ('cst-parts', 'Запчасти и расходные материалы', 'zapchasti-i-raskhodnye-materialy', 'cst', 0),
      ('cst-dop', 'Дополнительное оборудование', 'dopolnitelnoe-oborudovanie', 'cst', 0)
    `);
    
    // WoodTec Level 1
    await db.execute(sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('woodtec-mebel', 'Для производства мебели', 'dlya-proizvodstva-mebeli', 'woodtec', 0),
      ('woodtec-derevo', 'Для деревообработки', 'dlya-derevoobrabotki', 'woodtec', 0)
    `);
    
    // WoodTec -> Мебель
    await db.execute(sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('woodtec-mebel-format', 'Форматно-раскроечные станки', 'formatno-raskroechnye', 'woodtec-mebel', 0),
      ('woodtec-mebel-kromka', 'Кромкооблицовочные станки', 'kromkooblitsovochnye', 'woodtec-mebel', 0),
      ('woodtec-mebel-sverlenie', 'Сверлильно-присадочные станки', 'sverlilno-prisadochnye', 'woodtec-mebel', 0),
      ('woodtec-mebel-center', 'Обрабатывающие центры с ЧПУ', 'obrabatyvayushchie-tsentry-chpu', 'woodtec-mebel', 0),
      ('woodtec-mebel-press', 'Мембранно-вакуумные прессы', 'membranno-vakuumnye-pressy', 'woodtec-mebel', 0),
      ('woodtec-mebel-shpon', 'Оборудование для работы со шпоном', 'oborudovanie-dlya-shpona', 'woodtec-mebel', 0),
      ('woodtec-mebel-dop', 'Дополнительное оборудование', 'dopolnitelnoe-oborudovanie-mebel', 'woodtec-mebel', 0),
      ('woodtec-mebel-parts', 'Запчасти и комплектующие', 'zapchasti-mebel', 'woodtec-mebel', 0),
      ('woodtec-mebel-manual', 'Ручной инструмент', 'ruchnoy-instrument', 'woodtec-mebel', 0)
    `);
    
    // WoodTec -> Деревообработка
    await db.execute(sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('woodtec-derevo-kruglopil', 'Круглопильные станки', 'kruglopilnye-stanki', 'woodtec-derevo', 0),
      ('woodtec-derevo-tokar', 'Токарные станки по дереву', 'tokarnye-stanki-po-derevu', 'woodtec-derevo', 0),
      ('woodtec-derevo-4storon', 'Четырехсторонние строгальные станки', 'chetyrekhstoronnye-strogalnye', 'woodtec-derevo', 0),
      ('woodtec-derevo-reysmus', 'Рейсмусовые станки', 'reysmuso vye-stanki', 'woodtec-derevo', 0),
      ('woodtec-derevo-fuga', 'Фуговальные станки', 'fugovalnye-stanki', 'woodtec-derevo', 0),
      ('woodtec-derevo-shlifoval', 'Шлифовальные станки', 'shlifovalnye-stanki', 'woodtec-derevo', 0),
      ('woodtec-derevo-frezer', 'Фрезерные станки', 'frezernye-stanki', 'woodtec-derevo', 0),
      ('woodtec-derevo-lentochka', 'Ленточнопильные станки по дереву', 'lentochnopilnye-stanki-derevo', 'woodtec-derevo', 0),
      ('woodtec-derevo-tortsovka', 'Торцовочные станки', 'tortsovochnye-stanki', 'woodtec-derevo', 0),
      ('woodtec-derevo-shponstrugal', 'Шпонострогальные станки', 'shponostrogalnye-stanki', 'woodtec-derevo', 0),
      ('woodtec-derevo-avtopodat', 'Автоподатчики', 'avtopodatchiki', 'woodtec-derevo', 0),
      ('woodtec-derevo-dust', 'Стружкоотсосы', 'struzhkootsosy', 'woodtec-derevo', 0),
      ('woodtec-derevo-dop', 'Дополнительное оборудование', 'dopolnitelnoe-oborudovanie-derevo', 'woodtec-derevo', 0),
      ('woodtec-derevo-parts', 'Запчасти и комплектующие', 'zapchasti-derevo', 'woodtec-derevo', 0)
    `);
    
    // MetalTec subcategories
    await db.execute(sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('metaltec-frezer', 'Фрезерные обрабатывающие центры с ЧПУ', 'frezernye-tsentry-chpu', 'metaltec', 0),
      ('metaltec-tokar', 'Токарные станки с ЧПУ', 'tokarnye-stanki-chpu', 'metaltec', 0),
      ('metaltec-laser', 'Оптоволоконные лазеры', 'optovolokonnye-lazery', 'metaltec', 0),
      ('metaltec-lentochka', 'Ленточнопильные станки', 'lentochnopilnye-stanki-metal', 'metaltec', 0),
      ('metaltec-press', 'Листогибочные гидравлические прессы', 'listogibochnye-pressy', 'metaltec', 0),
      ('metaltec-eroziya', 'Электроэрозионные станки', 'elektroerozionnye-stanki', 'metaltec', 0),
      ('metaltec-trubogib', 'Трубогибы', 'trubogiby', 'metaltec', 0),
      ('metaltec-svarka', 'Аппараты лазерной сварки', 'apparaty-lazernoy-svarki', 'metaltec', 0),
      ('metaltec-shlifoval', 'Шлифовальные станки', 'shlifovalnye-stanki-metal', 'metaltec', 0)
    `);
    
    // IRONMAC subcategories
    await db.execute(sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('ironmac-kompressor', 'Винтовые компрессоры', 'vintovye-kompressory', 'ironmac', 0),
      ('ironmac-blok', 'Блочные станции', 'blochnye-stantsii', 'ironmac', 0),
      ('ironmac-resiver', 'Ресиверы', 'resivery', 'ironmac', 0),
      ('ironmac-osushitel', 'Рефрижераторные осушители', 'refrizheratornye-osushiteli', 'ironmac', 0)
    `);
    
    const finalCount = await db.execute(sql`SELECT COUNT(*) as count FROM ${categoriesTable}`);
    console.log(`✅ Production seeded: ${finalCount.rows[0].count} categories created`);
    
  } catch (error) {
    console.error('❌ Failed to ensure categories exist:', error);
    throw error;
  }
}

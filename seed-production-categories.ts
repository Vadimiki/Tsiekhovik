import { neon } from '@neondatabase/serverless';

const PRODUCTION_DATABASE_URL = process.env.DATABASE_URL;

if (!PRODUCTION_DATABASE_URL) {
  console.error('DATABASE_URL not found');
  process.exit(1);
}

const sql = neon(PRODUCTION_DATABASE_URL);

async function seedProductionCategories() {
  try {
    console.log('Starting production categories seed...\n');
    
    // Step 1: Add sort_order column if it doesn't exist
    console.log('Step 1: Ensuring sort_order column exists...');
    await sql`
      ALTER TABLE categories 
      ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0
    `;
    console.log('✅ Column ready\n');
    
    // Step 2: Delete all existing categories (if any)
    console.log('Step 2: Cleaning existing categories...');
    const existingCount = await sql`SELECT COUNT(*) as count FROM categories`;
    console.log(`Found ${existingCount[0].count} existing categories`);
    
    if (Number(existingCount[0].count) > 0) {
      console.log('Deleting existing categories...');
      await sql`DELETE FROM categories`;
    }
    console.log('✅ Table cleaned\n');
    
    // Step 3: Insert all 69 categories
    console.log('Step 3: Inserting 69 categories...\n');
    
    // Main categories (Level 0)
    console.log('Creating main categories...');
    await sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('cehovik', 'Цеховик', 'cehovik', NULL, 1),
      ('cst', 'ЦСТ', 'cst', NULL, 2),
      ('woodtec', 'WoodTec', 'woodtec', NULL, 3),
      ('metaltec', 'MetalTec', 'metaltec', NULL, 4),
      ('ironmac', 'IRONMAC', 'ironmac', NULL, 5)
    `;
    console.log('✅ 5 main categories created');
    
    // Цеховик subcategories (20)
    console.log('Creating Цеховик subcategories...');
    await sql`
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
    `;
    console.log('✅ 20 Цеховик subcategories created');
    
    // ЦСТ subcategories (6)
    console.log('Creating ЦСТ subcategories...');
    await sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('cst-format', 'Форматно-раскроечные станки и центры', 'formatno-raskroechnye-stanki', 'cst', 0),
      ('cst-kromka', 'Кромкооблицовочные станки', 'kromkooblitsovochnye-stanki', 'cst', 0),
      ('cst-sverlenie', 'Сверлильно-присадочные станки', 'sverlilno-prisadochnye-stanki', 'cst', 0),
      ('cst-center', 'Обрабатывающие центры', 'obrabatyvayushchie-tsentry', 'cst', 0),
      ('cst-parts', 'Запчасти и расходные материалы', 'zapchasti-i-raskhodnye-materialy', 'cst', 0),
      ('cst-dop', 'Дополнительное оборудование', 'dopolnitelnoe-oborudovanie', 'cst', 0)
    `;
    console.log('✅ 6 ЦСТ subcategories created');
    
    // WoodTec Level 1 (2)
    console.log('Creating WoodTec level-1 subcategories...');
    await sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('woodtec-mebel', 'Для производства мебели', 'dlya-proizvodstva-mebeli', 'woodtec', 0),
      ('woodtec-derevo', 'Для деревообработки', 'dlya-derevoobrabotki', 'woodtec', 0)
    `;
    console.log('✅ 2 WoodTec level-1 categories created');
    
    // WoodTec -> Для производства мебели (9)
    console.log('Creating WoodTec -> Мебель subcategories...');
    await sql`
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
    `;
    console.log('✅ 9 WoodTec Мебель subcategories created');
    
    // WoodTec -> Для деревообработки (14)
    console.log('Creating WoodTec -> Деревообработка subcategories...');
    await sql`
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
    `;
    console.log('✅ 14 WoodTec Деревообработка subcategories created');
    
    // MetalTec subcategories (9)
    console.log('Creating MetalTec subcategories...');
    await sql`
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
    `;
    console.log('✅ 9 MetalTec subcategories created');
    
    // IRONMAC subcategories (4)
    console.log('Creating IRONMAC subcategories...');
    await sql`
      INSERT INTO categories (id, name, slug, parent_id, sort_order) VALUES
      ('ironmac-kompressor', 'Винтовые компрессоры', 'vintovye-kompressory', 'ironmac', 0),
      ('ironmac-blok', 'Блочные станции', 'blochnye-stantsii', 'ironmac', 0),
      ('ironmac-resiver', 'Ресиверы', 'resivery', 'ironmac', 0),
      ('ironmac-osushitel', 'Рефрижераторные осушители', 'refrizheratornye-osushiteli', 'ironmac', 0)
    `;
    console.log('✅ 4 IRONMAC subcategories created');
    
    // Final verification
    console.log('\n' + '='.repeat(60));
    const finalCount = await sql`SELECT COUNT(*) as count FROM categories`;
    console.log(`\n✅ Total categories in production: ${finalCount[0].count}`);
    
    if (Number(finalCount[0].count) === 69) {
      console.log('✅ SUCCESS! All 69 categories have been seeded to production!');
      
      // Show main categories
      const mainCats = await sql`
        SELECT id, name, sort_order 
        FROM categories 
        WHERE parent_id IS NULL 
        ORDER BY sort_order
      `;
      
      console.log('\nMain categories in correct order:');
      mainCats.forEach((cat: any) => {
        console.log(`  ${cat.sort_order}. ${cat.name}`);
      });
      
      console.log('\n🎉 Production database is ready!');
      console.log('Refresh your production site to see all categories.');
    } else {
      console.error(`\n❌ ERROR: Expected 69 categories but got ${finalCount[0].count}`);
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n❌ Seed failed:', error);
    process.exit(1);
  }
}

seedProductionCategories();

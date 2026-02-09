import fs from 'fs';
import { db } from '../server/db';
import { machinery, categoriesTable } from '../shared/schema';
import { eq } from 'drizzle-orm';

const xmlFile = '/tmp/metaltec.xml';

interface YmlCategory {
  id: string;
  parentId: string | null;
  name: string;
}

interface YmlOffer {
  id: string;
  name: string;
  price: number | null;
  description: string;
  images: string[];
  categoryId: string | null;
  url: string | null;
  available: boolean;
  vendor: string | null;
  currencyId: string | null;
}

function transliterate(text: string): string {
  const map: Record<string, string> = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
    'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
    'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
    'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch',
    'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
  };
  return text
    .toLowerCase()
    .split('')
    .map(char => map[char] || char)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 60);
}

function getTagText(xml: string, tag: string): string | null {
  const regex = new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?(.*?)(?:\\]\\]>)?<\\/${tag}>`, 's');
  const match = regex.exec(xml);
  return match ? match[1].trim() : null;
}

function getAllTagTexts(xml: string, tag: string): string[] {
  const regex = new RegExp(`<${tag}>(.*?)<\\/${tag}>`, 'g');
  const results: string[] = [];
  let match;
  while ((match = regex.exec(xml)) !== null) {
    results.push(match[1].trim());
  }
  return results;
}

function parseCategories(xml: string): YmlCategory[] {
  const catRegex = /<category\s+id="(\d+)"[\s\S]*?(?:parentId="(\d+)")?[\s\S]*?>([\s\S]*?)<\/category>/g;
  const cats: YmlCategory[] = [];
  let match;
  while ((match = catRegex.exec(xml)) !== null) {
    const parentMatch = match[0].match(/parentId="(\d+)"/);
    cats.push({
      id: match[1],
      parentId: parentMatch ? parentMatch[1] : null,
      name: match[3].trim()
    });
  }
  return cats;
}

function parseOffers(xml: string): YmlOffer[] {
  const offerRegex = /<offer\s+id="(\d+)"[^>]*available="(\w+)"[^>]*>([\s\S]*?)<\/offer>/g;
  const offers: YmlOffer[] = [];
  let match;
  while ((match = offerRegex.exec(xml)) !== null) {
    const body = match[3];
    const name = getTagText(body, 'name');
    if (!name) continue;

    const priceText = getTagText(body, 'price');
    const price = priceText ? parseInt(priceText) : null;

    const descRaw = getTagText(body, 'description') || '';
    const description = descRaw
      .replace(/<!\[CDATA\[/g, '')
      .replace(/\]\]>/g, '')
      .replace(/<[^>]+>/g, '')
      .trim();

    const images = getAllTagTexts(body, 'picture');
    const categoryId = getTagText(body, 'categoryId');
    const url = getTagText(body, 'url');
    const vendor = getTagText(body, 'vendor');
    const currencyId = getTagText(body, 'currencyId');

    offers.push({
      id: match[1],
      name,
      price,
      description,
      images,
      categoryId,
      url,
      available: match[2] === 'true',
      vendor,
      currencyId,
    });
  }
  return offers;
}

function detectMachineType(name: string, catName: string): string {
  const lower = (name + ' ' + catName).toLowerCase();
  if (lower.includes('фрезерн') || lower.includes('обрабатывающ') || lower.includes('обрабатывающий центр')) return 'Фрезерный';
  if (lower.includes('токарн')) return 'Токарный';
  if (lower.includes('лазер') || lower.includes('оптоволокон')) return 'Лазерный';
  if (lower.includes('ленточнопил') || lower.includes('ленточно-пил')) return 'Ленточнопильный';
  if (lower.includes('шлифовальн')) return 'Шлифовальный';
  if (lower.includes('листогиб') || lower.includes('пресс')) return 'Листогибочный';
  if (lower.includes('гильотин')) return 'Гильотинные ножницы';
  if (lower.includes('плазм') || lower.includes('газорез')) return 'Плазменный';
  if (lower.includes('труб') || lower.includes('трубогиб')) return 'Трубогибочный';
  if (lower.includes('электроэроз')) return 'Электроэрозионный';
  if (lower.includes('сверлильн')) return 'Сверлильный';
  if (lower.includes('вальц') || lower.includes('листогиб')) return 'Вальцовочный';
  if (lower.includes('координатн')) return 'Координатный';
  return 'Другое';
}

function extractSpecsFromDescription(description: string): string {
  const lines = description
    .split(/\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);
  const specLines = lines.filter(l => l.includes(':') || l.match(/^\d/) || l.match(/мм|кг|кВт|м\/мин|об\/мин/i));
  if (specLines.length > 0) return specLines.join('\n');
  return description.substring(0, 500);
}

const METALTEC_ROOT = 'metaltec';

async function main() {
  console.log('Reading MetalTec XML feed...');
  const xml = fs.readFileSync(xmlFile, 'utf-8');

  console.log('Parsing categories...');
  const ymlCategories = parseCategories(xml);
  console.log(`Found ${ymlCategories.length} categories in YML`);

  console.log('Parsing offers...');
  const offers = parseOffers(xml);
  console.log(`Found ${offers.length} offers in YML`);

  const existingCats = await db.select().from(categoriesTable);
  const existingCatIds = new Set(existingCats.map(c => c.id));
  console.log(`Existing categories in DB: ${existingCats.length}`);

  const existingMachinery = await db.select().from(machinery);
  const existingNames = new Set(existingMachinery.map(m => m.name.toLowerCase().trim()));
  console.log(`Existing machinery in DB: ${existingMachinery.length}`);

  const ymlToDbCatId: Record<string, string> = {};
  const rootCats = ymlCategories.filter(c => !c.parentId);
  const childCats = ymlCategories.filter(c => c.parentId);

  console.log('\n=== Creating MetalTec categories ===');

  for (const cat of rootCats) {
    const dbId = `${METALTEC_ROOT}-${transliterate(cat.name)}`;
    ymlToDbCatId[cat.id] = dbId;

    if (!existingCatIds.has(dbId)) {
      try {
        await db.insert(categoriesTable).values({
          id: dbId,
          name: cat.name,
          slug: dbId,
          parentId: METALTEC_ROOT,
          sortOrder: 0,
          isHidden: false,
        } as any);
        existingCatIds.add(dbId);
        console.log(`  Created root: ${cat.name} (${dbId})`);
      } catch (err: any) {
        if (err.message?.includes('duplicate')) {
          console.log(`  Exists: ${cat.name}`);
        } else {
          console.error(`  Error creating ${cat.name}:`, err.message);
        }
      }
    } else {
      console.log(`  Exists: ${cat.name} (${dbId})`);
    }
  }

  for (const cat of childCats) {
    const parentDbId = ymlToDbCatId[cat.parentId!];
    if (!parentDbId) {
      console.log(`  Skipping orphan: ${cat.name} (parent=${cat.parentId})`);
      continue;
    }
    const dbId = `${parentDbId}-${transliterate(cat.name).substring(0, 30)}`;
    ymlToDbCatId[cat.id] = dbId;

    if (!existingCatIds.has(dbId)) {
      try {
        await db.insert(categoriesTable).values({
          id: dbId,
          name: cat.name,
          slug: dbId,
          parentId: parentDbId,
          sortOrder: 0,
          isHidden: false,
        } as any);
        existingCatIds.add(dbId);
        console.log(`  Created child: ${cat.name} (${dbId}) under ${parentDbId}`);
      } catch (err: any) {
        if (err.message?.includes('duplicate')) {
          console.log(`  Exists: ${cat.name}`);
        } else {
          console.error(`  Error creating ${cat.name}:`, err.message);
        }
      }
    } else {
      console.log(`  Exists: ${cat.name} (${dbId})`);
    }
  }

  console.log('\n=== Importing MetalTec machinery ===');
  let imported = 0, skipped = 0, errors = 0;

  for (const offer of offers) {
    if (!offer.available) {
      skipped++;
      continue;
    }

    if (existingNames.has(offer.name.toLowerCase().trim())) {
      skipped++;
      continue;
    }

    const ymlCatId = offer.categoryId;
    let dbCatId = ymlCatId ? ymlToDbCatId[ymlCatId] : null;
    if (!dbCatId) {
      dbCatId = METALTEC_ROOT;
    }

    const ymlCat = ymlCatId ? ymlCategories.find(c => c.id === ymlCatId) : null;
    const catName = ymlCat?.name || '';
    const machineType = detectMachineType(offer.name, catName);
    const specs = extractSpecsFromDescription(offer.description);
    const currency = offer.currencyId === 'USD' ? 'USD' : offer.currencyId === 'EUR' ? 'RUB' : 'RUB';

    try {
      const machineryId = `metaltec-${offer.id}`;
      await db.insert(machinery).values({
        id: machineryId,
        name: offer.name,
        description: offer.description,
        price: offer.price ? offer.price.toString() : '0',
        images: offer.images,
        categoryId: dbCatId,
        category: catName || 'MetalTec',
        specifications: specs,
        videoUrl: '',
        machineType,
        material: 'Металл',
        power: '',
        dimensions: '',
        purpose: '',
        currency,
      } as any);

      existingNames.add(offer.name.toLowerCase().trim());
      imported++;

      if (imported % 20 === 0) {
        console.log(`  Imported ${imported} machines...`);
      }
    } catch (err: any) {
      if (err.message?.includes('duplicate')) {
        skipped++;
      } else {
        errors++;
        console.error(`  Error importing "${offer.name}":`, err.message?.substring(0, 100));
      }
    }
  }

  console.log(`\n=== MetalTec Import Summary ===`);
  console.log(`Categories created: ${Object.keys(ymlToDbCatId).length}`);
  console.log(`Machinery imported: ${imported}`);
  console.log(`Machinery skipped: ${skipped}`);
  console.log(`Errors: ${errors}`);

  const finalCats = await db.select().from(categoriesTable);
  const finalMach = await db.select().from(machinery);
  console.log(`\nDB totals: ${finalCats.length} categories, ${finalMach.length} machinery`);

  process.exit(0);
}

main().catch(err => {
  console.error('Import failed:', err);
  process.exit(1);
});

import fs from 'fs';
import { db } from '../server/db';
import { machinery, categoriesTable } from '../shared/schema';

const xmlFile = '/tmp/delta.xml';

// Root categories from Delta-Tehno to import (exclude: 1567 Клеевые материалы, 1597 Запасные части, 2592 Инструмент)
const ALLOWED_ROOT_IDS = new Set(['1308', '1346', '1397', '1417']);

const DELTA_ROOT = 'delta-tehno';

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
  specifications: string;
  images: string[];
  categoryId: string | null;
  available: boolean;
  vendor: string | null;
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
    .substring(0, 55);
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

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseSpecsFromParam(paramContent: string): string {
  // PHP serialized: a:2:{s:4:"TEXT";s:XXXX:"...content...";s:4:"TYPE";s:4:"HTML";}
  const match = paramContent.match(/s:4:"TEXT";s:\d+:"([\s\S]*?)";s:4:"TYPE"/);
  if (!match) return '';
  const html = match[1];
  const text = stripHtml(html);
  // Extract lines that look like specs (name + value pairs)
  const lines = text.split(/\s{2,}/).map(l => l.trim()).filter(l => l.length > 0);
  const specs: string[] = [];
  for (let i = 0; i < lines.length - 1; i++) {
    const line = lines[i];
    const next = lines[i + 1];
    // If current line looks like a spec name (contains comma, мм, кг, кВт etc. in next)
    if (line.length > 2 && line.length < 80 && !line.match(/^\d/)) {
      if (next.match(/^\d|^[0-9*x×-]/) || next.match(/мм|кг|кВт|об|м\/|[0-9]/)) {
        specs.push(`${line}: ${next}`);
        i++;
        continue;
      }
    }
    if (line.match(/мм|кг|кВт|об\/мин|м\/мин/i) && line.includes(':')) {
      specs.push(line);
    }
  }
  return specs.length > 0 ? specs.join('\n') : lines.slice(0, 20).join('\n');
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
      name: match[3].trim(),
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
    const description = stripHtml(
      descRaw.replace(/<!\[CDATA\[/g, '').replace(/\]\]>/g, '')
    ).substring(0, 1000);

    // Extract specs from <param name="Характеристики">
    const paramMatch = body.match(/<param[^>]*>([\s\S]*?)<\/param>/);
    const specifications = paramMatch ? parseSpecsFromParam(paramMatch[1]) : '';

    const images = getAllTagTexts(body, 'picture');
    const categoryId = getTagText(body, 'categoryId');
    const vendor = getTagText(body, 'vendor');

    offers.push({
      id: match[1],
      name,
      price,
      description,
      specifications,
      images,
      categoryId,
      available: match[2] === 'true',
      vendor,
    });
  }
  return offers;
}

function detectMachineType(name: string, catName: string): string {
  const lower = (name + ' ' + catName).toLowerCase();
  if (lower.includes('кромкооблицовочн')) return 'Кромкооблицовочный';
  if (lower.includes('форматно-раскроечн') || lower.includes('форматно раскроечн')) return 'Форматно-раскроечный';
  if (lower.includes('фрезерн') && lower.includes('чпу')) return 'Фрезерный с ЧПУ';
  if (lower.includes('фрезерн')) return 'Фрезерный';
  if (lower.includes('сверлильно-присадочн') || lower.includes('сверлильно присадочн')) return 'Сверлильно-присадочный';
  if (lower.includes('сверлильн')) return 'Сверлильный';
  if (lower.includes('шлифовальн')) return 'Шлифовальный';
  if (lower.includes('четырехсторонн')) return 'Четырехсторонний';
  if (lower.includes('рейсмусов')) return 'Рейсмусовый';
  if (lower.includes('фуговальн')) return 'Фуговальный';
  if (lower.includes('ленточнопил') || lower.includes('ленточно-пил')) return 'Ленточнопильный';
  if (lower.includes('круглопильн') || lower.includes('пильн')) return 'Пильный';
  if (lower.includes('токарн')) return 'Токарный';
  if (lower.includes('пресс')) return 'Пресс';
  if (lower.includes('лазер')) return 'Лазерный';
  if (lower.includes('покрасочн') || lower.includes('покрасочная камер')) return 'Покрасочное оборудование';
  if (lower.includes('аспирац') || lower.includes('пылеулавл')) return 'Система аспирации';
  if (lower.includes('заточн')) return 'Заточной';
  if (lower.includes('токарн')) return 'Токарный';
  return 'Прочее';
}

function detectMaterial(catName: string, parentCatName: string): string {
  const lower = (catName + ' ' + parentCatName).toLowerCase();
  if (lower.includes('металл') || lower.includes('металлообраб')) return 'Металл';
  if (lower.includes('дерев') || lower.includes('деревообраб') || lower.includes('мебел') || lower.includes('древесин')) return 'Дерево';
  return 'Дерево, Металл';
}

// Build a set of all category IDs that belong to allowed root categories
function getAllowedCategoryIds(cats: YmlCategory[]): Set<string> {
  const catMap = new Map(cats.map(c => [c.id, c]));
  const allowed = new Set<string>();

  function addWithDescendants(id: string) {
    allowed.add(id);
    cats.filter(c => c.parentId === id).forEach(child => addWithDescendants(child.id));
  }

  ALLOWED_ROOT_IDS.forEach(rootId => {
    if (catMap.has(rootId)) addWithDescendants(rootId);
  });

  return allowed;
}

async function main() {
  console.log('Reading Delta-Tehno XML feed...');
  const xml = fs.readFileSync(xmlFile, 'utf-8');
  console.log(`File size: ${(xml.length / 1024 / 1024).toFixed(1)} MB`);

  console.log('Parsing categories...');
  const allCategories = parseCategories(xml);
  console.log(`Found ${allCategories.length} categories in YML`);

  console.log('Parsing offers...');
  const allOffers = parseOffers(xml);
  console.log(`Found ${allOffers.length} offers in YML`);

  // Filter categories and offers to only include machinery
  const allowedCatIds = getAllowedCategoryIds(allCategories);
  const ymlCategories = allCategories.filter(c => allowedCatIds.has(c.id));
  const offers = allOffers.filter(o => o.categoryId && allowedCatIds.has(o.categoryId));
  console.log(`Filtered: ${ymlCategories.length} categories, ${offers.length} offers`);

  // Get existing DB data
  const existingCats = await db.select().from(categoriesTable);
  const existingCatIds = new Set(existingCats.map(c => c.id));
  const existingMachinery = await db.select().from(machinery);
  const existingIds = new Set(existingMachinery.map(m => m.id));
  console.log(`DB: ${existingCats.length} categories, ${existingMachinery.length} machinery`);

  // Create Дельта-Техно root category
  if (!existingCatIds.has(DELTA_ROOT)) {
    await db.insert(categoriesTable).values({
      id: DELTA_ROOT,
      name: 'Дельта-Техно',
      slug: DELTA_ROOT,
      parentId: null,
      sortOrder: 40,
      isHidden: false,
    } as any);
    existingCatIds.add(DELTA_ROOT);
    console.log('Created root: Дельта-Техно');
  } else {
    console.log('Root exists: Дельта-Техно');
  }

  // Map YML category IDs to DB IDs
  const ymlToDbCatId: Record<string, string> = {};

  // Process root-level allowed categories (direct children of the allowed roots)
  const allowedRootCats = ymlCategories.filter(c => ALLOWED_ROOT_IDS.has(c.id));
  console.log('\n=== Creating top-level categories ===');
  for (const cat of allowedRootCats) {
    const dbId = `${DELTA_ROOT}-${transliterate(cat.name)}`;
    ymlToDbCatId[cat.id] = dbId;
    if (!existingCatIds.has(dbId)) {
      try {
        await db.insert(categoriesTable).values({
          id: dbId,
          name: cat.name,
          slug: dbId,
          parentId: DELTA_ROOT,
          sortOrder: 0,
          isHidden: false,
        } as any);
        existingCatIds.add(dbId);
        console.log(`  Created: ${cat.name}`);
      } catch (err: any) {
        if (err.message?.includes('duplicate')) {
          console.log(`  Exists: ${cat.name}`);
        } else {
          console.error(`  Error: ${cat.name}:`, err.message);
        }
      }
    } else {
      console.log(`  Exists: ${cat.name}`);
    }
  }

  // Process remaining child categories in multiple passes to handle deep hierarchies
  const childCats = ymlCategories.filter(c => !ALLOWED_ROOT_IDS.has(c.id));
  console.log(`\n=== Creating ${childCats.length} subcategories ===`);

  // Up to 5 passes to resolve deep hierarchies
  for (let pass = 0; pass < 5; pass++) {
    let created = 0;
    for (const cat of childCats) {
      if (ymlToDbCatId[cat.id]) continue; // Already processed
      const parentDbId = cat.parentId ? ymlToDbCatId[cat.parentId] : null;
      if (!parentDbId) continue; // Parent not yet processed

      const dbId = `${parentDbId.substring(0, 40)}-${transliterate(cat.name).substring(0, 20)}`;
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
          created++;
        } catch (err: any) {
          if (!err.message?.includes('duplicate')) {
            console.error(`  Error creating ${cat.name}:`, err.message);
          } else {
            existingCatIds.add(dbId);
          }
        }
      } else {
        existingCatIds.add(dbId);
      }
    }
    if (created === 0) break;
    console.log(`  Pass ${pass + 1}: created ${created} subcategories`);
  }

  // Import machinery
  console.log(`\n=== Importing ${offers.length} machines ===`);
  let imported = 0, skipped = 0, errors = 0;

  // Build category name lookup
  const catNameMap = new Map(allCategories.map(c => [c.id, c.name]));

  for (const offer of offers) {
    if (!offer.available) { skipped++; continue; }

    const machineryId = `delta-${offer.id}`;
    if (existingIds.has(machineryId)) { skipped++; continue; }

    const ymlCatId = offer.categoryId;
    let dbCatId = ymlCatId ? ymlToDbCatId[ymlCatId] : null;
    if (!dbCatId) dbCatId = DELTA_ROOT;

    const catName = ymlCatId ? (catNameMap.get(ymlCatId) || '') : '';
    const parentCatId = ymlCatId ? (allCategories.find(c => c.id === ymlCatId)?.parentId || '') : '';
    const parentCatName = parentCatId ? (catNameMap.get(parentCatId) || '') : '';

    const machineType = detectMachineType(offer.name, catName);
    const material = detectMaterial(catName, parentCatName);

    const specs = offer.specifications ||
      offer.description.substring(0, 500);

    try {
      await db.insert(machinery).values({
        id: machineryId,
        name: offer.name,
        description: offer.description || `${offer.name}. Производитель: ${offer.vendor || 'Дельта-Техно'}.`,
        price: offer.price,
        images: offer.images,
        categoryId: dbCatId,
        category: catName || 'Дельта-Техно',
        specifications: specs,
        videoUrl: '',
        machineType,
        material,
        power: '',
        dimensions: '',
        purpose: '',
        currency: 'RUB',
        rating: 3,
      } as any);

      existingIds.add(machineryId);
      imported++;

      if (imported % 50 === 0) {
        console.log(`  Imported ${imported}...`);
      }
    } catch (err: any) {
      if (err.message?.includes('duplicate')) {
        skipped++;
      } else {
        errors++;
        console.error(`  Error: "${offer.name}":`, err.message?.substring(0, 100));
      }
    }
  }

  const finalCats = await db.select().from(categoriesTable);
  const finalMach = await db.select().from(machinery);
  console.log(`\n=== Delta-Tehno Import Summary ===`);
  console.log(`Categories: ${Object.keys(ymlToDbCatId).length + 1} (including root)`);
  console.log(`Machinery imported: ${imported}`);
  console.log(`Skipped: ${skipped}`);
  console.log(`Errors: ${errors}`);
  console.log(`\nDB totals: ${finalCats.length} categories, ${finalMach.length} machinery`);

  process.exit(0);
}

main().catch(err => {
  console.error('Import failed:', err);
  process.exit(1);
});

import fs from 'fs';
import { db } from '../server/db';
import { machinery, categoriesTable } from '../shared/schema';
import { eq } from 'drizzle-orm';

const xmlFile = '/tmp/woodtec_feed.xml';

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
  const catRegex = /<category id="(\d+)"(?:\s+parentId="(\d+)")?\s*>(.*?)<\/category>/g;
  const cats: YmlCategory[] = [];
  let match;
  while ((match = catRegex.exec(xml)) !== null) {
    cats.push({ id: match[1], parentId: match[2] || null, name: match[3].trim() });
  }
  return cats;
}

function parseOffers(xml: string): YmlOffer[] {
  const offerRegex = /<offer id="(\d+)"[^>]*available="(\w+)"[^>]*>([\s\S]*?)<\/offer>/g;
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
      .trim();

    const images = getAllTagTexts(body, 'picture');
    const categoryId = getTagText(body, 'categoryId');
    const url = getTagText(body, 'url');

    offers.push({
      id: match[1],
      name,
      price,
      description,
      images,
      categoryId,
      url,
      available: match[2] === 'true',
    });
  }
  return offers;
}

function detectMachineType(name: string, catName: string): string | null {
  const lower = (name + ' ' + catName).toLowerCase();
  if (lower.includes('форматно-раскроечн')) return 'Форматно-раскроечный';
  if (lower.includes('кромкооблиц')) return 'Кромкооблицовочный';
  if (lower.includes('сверлильно-присадоч')) return 'Сверлильно-присадочный';
  if (lower.includes('фрезерн') || lower.includes('гравироваль')) return 'Фрезерный';
  if (lower.includes('токарн')) return 'Другое';
  if (lower.includes('лазер')) return 'Лазерный';
  if (lower.includes('ленточнопил') || lower.includes('ленточно-пил')) return 'Ленточнопильный';
  if (lower.includes('шлифовальн')) return 'Шлифовальный';
  if (lower.includes('компрессор')) return 'Компрессор';
  if (lower.includes('пылеулавл') || lower.includes('аспирацион')) return 'Другое';
  if (lower.includes('пресс')) return 'Другое';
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

function getCategoryPath(ymlCats: YmlCategory[], catId: string): string[] {
  const cat = ymlCats.find(c => c.id === catId);
  if (!cat) return [];
  if (cat.parentId) {
    return [...getCategoryPath(ymlCats, cat.parentId), cat.name];
  }
  return [cat.name];
}

const categoryMapping: Record<string, string> = {
  '32': 'woodtec-mebel-format',
  '34': 'woodtec-mebel-sverl',
  '36': 'woodtec-derevo-usozar',
  '40': 'woodtec-derevo',
  '41': 'woodtec-derevo-kombi',
  '42': 'woodtec-derevo-lenta-shlif',
  '50': 'woodtec-derevo-reysmus',
  '51': 'woodtec-derevo-fugoval',
  '52': 'woodtec-derevo-frezer',
  '53': 'woodtec-derevo-kruglo',
  '54': 'woodtec-derevo-lenta-pil',
  '55': 'woodtec-derevo-kopir',
  '65': 'woodtec-derevo-torcov',
  '74': 'woodtec-derevo-tokarn',
  '76': 'woodtec-derevo-avtopodat',
  '78': 'woodtec-derevo-sverpaz',
  '89': 'woodtec-derevo-kruglopal',
  '101': 'woodtec-derevo-fugoval2',
  '44': 'woodtec-mebel-press',
  '37': 'woodtec-mebel-frezer',
  '66': 'woodtec-derevo-kalibr',
  '33': 'woodtec-mebel-kromka',
  '43': 'woodtec-kompressor',
  '72': 'woodtec-laser-graver',
  '79': 'woodtec-mebel-sverl-chpu',
  '81': 'woodtec-derevo-shchet',
  '83': 'woodtec-mebel-pokraska',
  '94': 'woodtec-laser-metal',
  '98': 'woodtec-laser-kamen',
  '99': 'woodtec-derevo-nastol',
  '100': 'woodtec-rashodnye',
  '45': 'woodtec-pyleulav',
  '136': 'woodtec-mebel-format-chpu',
  '109': 'woodtec-derevo-zatoch',
};

const subCategoryMapping: Record<string, { parentMapping: string; name: string }> = {
  '64': { parentMapping: '37', name: 'Токарно-фрезерные станки' },
  '85': { parentMapping: '37', name: 'Станки с автоматической сменой инструмента' },
  '86': { parentMapping: '37', name: 'Настольные станки ЧПУ' },
  '87': { parentMapping: '37', name: 'Станки с воздушным охлаждением' },
  '88': { parentMapping: '37', name: 'Станки с токарной приставкой' },
  '91': { parentMapping: '37', name: 'Станки с водяным охлаждением' },
  '92': { parentMapping: '37', name: 'Станки с наклоном шпинделя' },
  '95': { parentMapping: '37', name: 'Многошпиндельные станки' },
  '102': { parentMapping: '37', name: 'Вакуумные насосы' },
  '106': { parentMapping: '37', name: 'Фрезерные станки серии ECO' },
  '110': { parentMapping: '37', name: 'Фрезерные станки Nesting' },
  '119': { parentMapping: '37', name: 'Обрабатывающие центры с ЧПУ' },
  '137': { parentMapping: '37', name: 'Оборудование для наружной рекламы' },
  '67': { parentMapping: '33', name: 'Криволинейные станки' },
  '68': { parentMapping: '33', name: 'Профессиональная серия' },
  '69': { parentMapping: '33', name: 'Промышленные кромкооблицовочные' },
  '93': { parentMapping: '33', name: 'Оборудование для кромкооблицовочных' },
  '97': { parentMapping: '33', name: 'Автоматические кромкооблицовочные' },
  '70': { parentMapping: '43', name: 'Винтовые компрессоры' },
  '82': { parentMapping: '43', name: 'Поршневые компрессоры' },
  '114': { parentMapping: '45', name: 'Для крупнодисперсной пыли' },
  '115': { parentMapping: '45', name: 'Для мелкодисперсной пыли' },
};

const consumablesSubcategories: Record<string, string> = {
  '107': 'Лесопильные дисковые пилы',
  '108': 'Дисковые пилы для ФР станков',
  '113': 'Патроны и свёрла',
  '118': 'Дисковые пилы столярные',
  '122': 'Ножи строгальные',
  '127': 'Алмазные дисковые пилы',
  '128': 'Патроны и цанги для ЧПУ',
  '138': 'Дисковые пилы для ФР центров с ЧПУ',
  '141': 'Дисковые пилы по алюминию',
  '145': 'Фрезы для сращивания древесины',
  '146': 'Ленточное полотно по дереву',
  '116': 'Дисковые пилы WoodTec для ФР',
  '117': 'Дисковые пилы SMD для ФР',
  '123': 'Ножи строгальные DS',
  '124': 'Ножи с твердосплавной напайкой',
  '125': 'Ножевые заготовки',
  '126': 'Ножи строгальные HSS',
  '139': 'Ножи строгальные SMD',
  '129': 'Цанговые патроны',
  '130': 'Цанги ER20',
  '131': 'Цанги ER25',
  '132': 'Цанги ER32',
};

async function main() {
  console.log('Reading XML feed...');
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

  const newCategoriesNeeded: { id: string; name: string; slug: string; parentId: string }[] = [];

  for (const [ymlId, dbId] of Object.entries(categoryMapping)) {
    if (!existingCatIds.has(dbId)) {
      const ymlCat = ymlCategories.find(c => c.id === ymlId);
      if (!ymlCat) continue;
      
      let parentId = 'woodtec';
      if (['40', '41', '42', '50', '51', '52', '53', '54', '55', '65', '74', '76', '78', '89', '101', '66', '81', '99', '109', '36'].includes(ymlId)) {
        parentId = 'woodtec-derevo';
      } else if (['32', '34', '37', '44', '33', '79', '83', '136'].includes(ymlId)) {
        parentId = 'woodtec-mebel';
      }
      
      newCategoriesNeeded.push({
        id: dbId,
        name: ymlCat.name,
        slug: dbId,
        parentId,
      });
    }
  }

  for (const [ymlId, info] of Object.entries(subCategoryMapping)) {
    const parentDbId = categoryMapping[info.parentMapping];
    if (!parentDbId) continue;
    
    const dbId = `${parentDbId}-${transliterate(info.name).substring(0, 20)}`;
    if (!existingCatIds.has(dbId)) {
      newCategoriesNeeded.push({
        id: dbId,
        name: info.name,
        slug: dbId,
        parentId: parentDbId,
      });
      categoryMapping[ymlId] = dbId;
    } else {
      categoryMapping[ymlId] = dbId;
    }
  }

  const rashodnyeId = 'woodtec-rashodnye';
  if (!existingCatIds.has(rashodnyeId)) {
    newCategoriesNeeded.push({
      id: rashodnyeId,
      name: 'Расходные материалы',
      slug: rashodnyeId,
      parentId: 'woodtec',
    });
  }

  for (const [ymlId, name] of Object.entries(consumablesSubcategories)) {
    const dbId = `woodtec-rash-${transliterate(name).substring(0, 20)}`;
    if (!existingCatIds.has(dbId)) {
      newCategoriesNeeded.push({
        id: dbId,
        name,
        slug: dbId,
        parentId: rashodnyeId,
      });
    }
    categoryMapping[ymlId] = dbId;
  }

  if (newCategoriesNeeded.length > 0) {
    console.log(`Creating ${newCategoriesNeeded.length} new categories...`);
    for (const cat of newCategoriesNeeded) {
      try {
        if (!existingCatIds.has(cat.parentId)) {
          console.log(`  Skipping ${cat.name} - parent ${cat.parentId} doesn't exist yet`);
          continue;
        }
        await db.insert(categoriesTable).values({
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          parentId: cat.parentId,
          sortOrder: 0,
          isHidden: false,
        });
        existingCatIds.add(cat.id);
        console.log(`  Created: ${cat.name} (${cat.id})`);
      } catch (err: any) {
        if (err.message?.includes('duplicate')) {
          console.log(`  Already exists: ${cat.name}`);
          existingCatIds.add(cat.id);
        } else {
          console.error(`  Error creating ${cat.name}:`, err.message);
        }
      }
    }
  }

  let imported = 0;
  let skipped = 0;
  let errors = 0;
  let noCat = 0;

  for (const offer of offers) {
    const normalizedName = offer.name.toLowerCase().trim();
    
    if (existingNames.has(normalizedName)) {
      skipped++;
      continue;
    }

    let dbCategoryId: string | null = null;
    let legacyCategory = 'WoodTec';
    
    if (offer.categoryId) {
      dbCategoryId = categoryMapping[offer.categoryId] || null;
      
      if (!dbCategoryId) {
        const ymlCat = ymlCategories.find(c => c.id === offer.categoryId);
        if (ymlCat && ymlCat.parentId) {
          dbCategoryId = categoryMapping[ymlCat.parentId] || null;
        }
      }
    }

    if (!dbCategoryId) {
      const lower = offer.name.toLowerCase();
      if (lower.includes('форматно-раскроечн')) dbCategoryId = 'woodtec-mebel-format';
      else if (lower.includes('кромкооблиц')) dbCategoryId = 'woodtec-mebel-kromka';
      else if (lower.includes('фрезерн') && lower.includes('чпу')) dbCategoryId = 'woodtec-mebel-frezer';
      else if (lower.includes('сверлильно')) dbCategoryId = 'woodtec-mebel-sverl';
      else if (lower.includes('лазер')) dbCategoryId = 'woodtec-laser-graver';
      else if (lower.includes('компрессор')) dbCategoryId = 'woodtec-kompressor';
      else if (lower.includes('нож') || lower.includes('пила') || lower.includes('фреза') || lower.includes('цанг') || lower.includes('патрон') || lower.includes('полотно')) dbCategoryId = 'woodtec-rashodnye';
      else {
        dbCategoryId = 'woodtec-derevo';
        noCat++;
      }
    }

    if (!existingCatIds.has(dbCategoryId)) {
      dbCategoryId = 'woodtec-derevo';
    }

    const catPath = offer.categoryId ? getCategoryPath(ymlCategories, offer.categoryId) : [];
    if (catPath.length > 0) {
      legacyCategory = catPath.join(' > ');
    }

    const specs = extractSpecsFromDescription(offer.description);
    const machineType = detectMachineType(offer.name, legacyCategory);

    try {
      await db.insert(machinery).values({
        name: offer.name,
        category: legacyCategory,
        categoryId: dbCategoryId,
        description: offer.description || offer.name,
        specifications: specs || 'Уточняйте характеристики у менеджера',
        rating: 4,
        images: offer.images.length > 0 ? offer.images.slice(0, 10) : [],
        price: offer.price || undefined,
        currency: 'RUB',
        machineType,
        material: 'Дерево',
      });
      existingNames.add(normalizedName);
      imported++;
      
      if (imported % 50 === 0) {
        console.log(`  Imported ${imported} so far...`);
      }
    } catch (err: any) {
      errors++;
      console.error(`  Error importing "${offer.name}":`, err.message?.substring(0, 100));
    }
  }

  console.log('\n=== IMPORT RESULTS ===');
  console.log(`Imported: ${imported}`);
  console.log(`Skipped (duplicates): ${skipped}`);
  console.log(`Errors: ${errors}`);
  console.log(`Auto-categorized (no YML category): ${noCat}`);
  console.log(`Total offers in feed: ${offers.length}`);
}

main().then(() => {
  console.log('Done!');
  process.exit(0);
}).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});

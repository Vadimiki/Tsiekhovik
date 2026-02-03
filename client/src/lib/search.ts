export interface SearchResult<T> {
  item: T;
  score: number;
  matches: string[];
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\wа-яА-Я\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text: string): string[] {
  return normalizeText(text).split(' ').filter(word => word.length > 0);
}

function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

function fuzzyMatch(query: string, text: string, threshold: number = 0.3): { matches: boolean; score: number } {
  const normalizedQuery = normalizeText(query);
  const normalizedText = normalizeText(text);
  
  if (normalizedText.includes(normalizedQuery)) {
    const position = normalizedText.indexOf(normalizedQuery);
    const exactBonus = position === 0 ? 0.3 : 0.1;
    return { matches: true, score: 1.0 + exactBonus };
  }
  
  const queryWords = tokenize(query);
  const textWords = tokenize(text);
  
  if (queryWords.length === 0) return { matches: false, score: 0 };
  
  let totalScore = 0;
  let matchedWords = 0;
  
  for (const queryWord of queryWords) {
    let bestWordScore = 0;
    
    for (const textWord of textWords) {
      if (textWord.includes(queryWord)) {
        const startBonus = textWord.startsWith(queryWord) ? 0.2 : 0;
        bestWordScore = Math.max(bestWordScore, 0.9 + startBonus);
        continue;
      }
      
      if (queryWord.includes(textWord) && textWord.length >= 3) {
        bestWordScore = Math.max(bestWordScore, 0.7);
        continue;
      }
      
      if (queryWord.length >= 3 && textWord.length >= 3) {
        const distance = levenshteinDistance(queryWord, textWord);
        const maxLen = Math.max(queryWord.length, textWord.length);
        const similarity = 1 - (distance / maxLen);
        
        if (similarity >= (1 - threshold)) {
          bestWordScore = Math.max(bestWordScore, similarity * 0.8);
        }
      }
    }
    
    if (bestWordScore > 0) {
      matchedWords++;
      totalScore += bestWordScore;
    }
  }
  
  if (matchedWords === 0) return { matches: false, score: 0 };
  
  const matchRatio = matchedWords / queryWords.length;
  const averageScore = totalScore / queryWords.length;
  const finalScore = averageScore * matchRatio;
  
  return { 
    matches: matchRatio >= 0.5 || (matchedWords >= 1 && queryWords.length === 1), 
    score: finalScore 
  };
}

export function searchItems<T>(
  items: T[],
  query: string,
  getSearchableFields: (item: T) => { text: string; weight: number }[]
): SearchResult<T>[] {
  if (!query.trim()) {
    return items.map(item => ({ item, score: 0, matches: [] }));
  }
  
  const results: SearchResult<T>[] = [];
  
  for (const item of items) {
    const fields = getSearchableFields(item);
    let totalScore = 0;
    const matches: string[] = [];
    
    for (const { text, weight } of fields) {
      if (!text) continue;
      
      const { matches: didMatch, score } = fuzzyMatch(query, text);
      
      if (didMatch) {
        totalScore += score * weight;
        matches.push(text.substring(0, 50));
      }
    }
    
    if (totalScore > 0) {
      results.push({ item, score: totalScore, matches });
    }
  }
  
  results.sort((a, b) => b.score - a.score);
  
  return results;
}

export function highlightMatch(text: string, query: string): string {
  if (!query.trim() || !text) return text;
  
  const normalizedQuery = normalizeText(query);
  const queryWords = tokenize(query);
  
  let result = text;
  
  for (const word of queryWords) {
    if (word.length < 2) continue;
    const regex = new RegExp(`(${word})`, 'gi');
    result = result.replace(regex, '**$1**');
  }
  
  return result;
}

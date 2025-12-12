
import { Chapter } from '../types';
import { KJV_DATA } from '../data/kjv';

// API Response Interface
interface BibleApiResponse {
  reference: string;
  verses: {
    book_id: string;
    book_name: string;
    chapter: number;
    verse: number;
    text: string;
  }[];
  text: string;
  translation_id: string;
  translation_name: string;
  translation_note: string;
}

// Map App Version IDs to API Translation IDs
// Only versions officially supported by bible-api.com are listed here
const VERSION_MAP: Record<string, string> = {
  'KJV': 'kjv',      
  'WEB': 'web',      
  'BBE': 'bbe',
  'WEBBE': 'webbe'
};

/**
 * Fetches chapter content from bible-api.com or local data
 */
export const fetchChapterContent = async (
  bookName: string,
  chapter: number,
  versionId: string
): Promise<Chapter> => {
  
  // 1. OFFLINE FIRST: Check if we have local KJV data
  if (versionId === 'KJV') {
    const localBook = KJV_DATA[bookName];
    if (localBook && localBook[chapter]) {
      // Return local data immediately
      return {
        book: bookName,
        chapterNumber: chapter,
        verses: localBook[chapter].map((text, index) => ({
          number: index + 1,
          text: text
        }))
      };
    }
  }

  // 2. ONLINE: Map Version ID (App -> API)
  const apiVersion = VERSION_MAP[versionId] || 'kjv';

  // 3. Encode book name
  const encodedBook = encodeURIComponent(bookName);

  try {
    const response = await fetch(
      `https://bible-api.com/${encodedBook}+${chapter}?translation=${apiVersion}`
    );

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const data: BibleApiResponse = await response.json();

    if (!data.verses || data.verses.length === 0) {
      throw new Error("No verses found");
    }

    // 4. Format Response
    return {
      book: data.verses[0].book_name, // Use the API's returned book name
      chapterNumber: chapter,
      verses: data.verses.map(v => ({
        number: v.verse,
        text: v.text // Raw text
      }))
    };

  } catch (error) {
    console.warn(`Failed to fetch Bible data for ${bookName} ${chapter} (${versionId}). Using fallback.`, error);
    return generateFallbackData(bookName, chapter);
  }
};

// Helper to fetch single verse text for Threads
export const fetchVerseText = async (reference: string, versionId: string = 'KJV'): Promise<string> => {
  try {
    // Parse "John 3:16" or "1 Peter 2:24"
    const lastSpaceIndex = reference.lastIndexOf(' ');
    if (lastSpaceIndex === -1) return "Invalid reference";

    const bookName = reference.substring(0, lastSpaceIndex);
    const rest = reference.substring(lastSpaceIndex + 1);
    
    // Handle "3:16" or "3:16-17" (take first verse)
    const [chapterStr, verseStr] = rest.split(':');
    const chapter = parseInt(chapterStr);
    const verseNum = parseInt(verseStr); // parseInt stops at non-numeric chars like '-'

    const chapterData = await fetchChapterContent(bookName, chapter, versionId);
    const verse = chapterData.verses.find(v => v.number === verseNum);

    return verse ? verse.text : "Verse text not found.";
  } catch (error) {
    console.error("Error fetching verse text:", error);
    return "Could not load verse text.";
  }
};

// Fallback Mock Data Logic (Used if API fails and no local data)
const PHRASES = [
  "In the beginning,",
  "God created the heavens and the earth.",
  "And the earth was without form, and void.",
  "And darkness was upon the face of the deep.",
  "And the Spirit of God moved upon the face of the waters.",
  "And God said, Let there be light: and there was light.",
  "And God saw the light, that it was good.",
  "And God divided the light from the darkness.",
  "And God called the light Day, and the darkness he called Night.",
  "And the evening and the morning were the first day."
];

const generateFallbackData = (bookName: string, chapter: number): Chapter => {
  // Simple fallback generator so the app doesn't crash
  const verseCount = 15;
  return {
    book: bookName,
    chapterNumber: chapter,
    verses: Array.from({ length: verseCount }, (_, i) => {
      const phrase = PHRASES[i % PHRASES.length];
      return {
        number: i + 1,
        text: `${phrase}`
      };
    })
  };
};

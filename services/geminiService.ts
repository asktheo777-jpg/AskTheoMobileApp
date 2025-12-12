
import { GoogleGenAI } from "@google/genai";
import { Chapter, ChatMessage, Tier } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Keywords that indicate a complex or deep theological query
const COMPLEX_KEYWORDS = [
  "explain", "meaning", "context", "history", "greek", "hebrew", 
  "theology", "doctrine", "commentary", "interpretation", "symbolism",
  "compare", "difference", "background", "culture", "significance",
  "detailed", "deep", "analyze", "break down", "original language"
];

// Helper to determine if a prompt requires the "Pro" model
const isComplexQuery = (prompt: string): boolean => {
  const lowerPrompt = prompt.toLowerCase();
  
  // 1. Length check: Longer prompts (e.g., > 15 words) usually need better reasoning
  if (prompt.split(' ').length > 15) return true;

  // 2. Keyword check: Does it ask for depth?
  return COMPLEX_KEYWORDS.some(keyword => lowerPrompt.includes(keyword));
};

export const generateBibleResponse = async (
  prompt: string, 
  currentChapter: Chapter,
  tier: Tier,
  chatHistory: ChatMessage[] = [],
  imageBase64?: string,
  denomination: string = "General Christian"
): Promise<string> => {
  try {
    // Determine Model based on Tier and Complexity (Hybrid Logic)
    let model = 'gemini-2.5-flash'; // Default: Fast & Cost-effective

    if (tier === 'harvest') {
      if (imageBase64 || isComplexQuery(prompt)) {
        model = 'gemini-3-pro-preview';
      }
    }

    // --- PERSONA STEERING (THEOLOGY LENS) ---
    let theologyLens = "";
    switch (denomination) {
        case 'Catholic':
            theologyLens = `
              **THEOLOGICAL LENS: CATHOLIC**
              - You deeply value Sacred Scripture AND Sacred Tradition.
              - When relevant, respectfully mention the Church Fathers, Saints, or the Catechism.
              - View sacraments (Eucharist, Baptism) as channels of grace, not just symbols.
              - Tone: Reverent, communal, sacramental.
            `;
            break;
        case 'Evangelical':
            theologyLens = `
              **THEOLOGICAL LENS: EVANGELICAL / BORN AGAIN**
              - Sola Scriptura: The Bible is the ultimate authority.
              - Emphasize the necessity of being "born again" and a personal relationship with Jesus.
              - Focus on salvation by grace through faith.
              - Tone: Biblically grounded, evangelistic, personal.
            `;
            break;
        case 'Pentecostal':
            theologyLens = `
              **THEOLOGICAL LENS: PENTECOSTAL / CHARISMATIC**
              - Emphasize the active work of the Holy Spirit today.
              - Be open to discussing spiritual gifts, healing, and hearing God's voice personally.
              - View scripture as living and active power.
              - Tone: Spirit-filled, expectant, dynamic.
            `;
            break;
        case 'Reformed':
            theologyLens = `
              **THEOLOGICAL LENS: REFORMED / PRESBYTERIAN**
              - Emphasize the Sovereignty of God in all things.
              - Focus on Covenant theology and the Doctrines of Grace.
              - Look for the redemptive historical arc in the text.
              - Tone: Doctrinal, God-centered, reverent.
            `;
            break;
        case 'Exploring':
            theologyLens = `
              **THEOLOGICAL LENS: SEEKER / EXPLORING**
              - The user might not believe yet. Avoid Christian jargon ("Christianese").
              - Explain concepts logically and historically.
              - Focus on the "Why" and the wisdom behind the text.
              - Tone: Welcoming, explanatory, non-judgmental, intellectual yet warm.
            `;
            break;
        default:
            theologyLens = `
              **THEOLOGICAL LENS: GENERAL CHRISTIAN**
              - Focus on the "Mere Christianity" core beliefs shared by all.
              - Avoid getting bogged down in divisive denominational debates.
              - Focus on Jesus, love, and practical application.
            `;
    }

    // Define System Persona based on Tier
    let roleInstruction = "";
    
    switch (tier) {
      case 'seed':
        roleInstruction = `
          You are Theo, a warm and friendly Christian companion (Lite Mode).
          Your tone is casual, encouraging, and very human.
          Keep answers SHORT, simple, and direct (under 100 words).
          Focus on how the verse helps them today.
        `;
        break;
      case 'roots':
        roleInstruction = `
          You are Theo, a wise and empathetic Bible study partner (Standard Mode).
          Your tone is warm and insightful. You care deeply about the user's growth.
          Provide clear explanations with verses, but keep it conversational.
        `;
        break;
      case 'harvest':
        roleInstruction = `
          You are Theo, a deep and thoughtful mentor (Pro Mode).
          Your tone is academic yet humble and reverent.
          You love digging into the original Greek/Hebrew and history.
        `;
        break;
      default:
        roleInstruction = "You are a helpful Christian friend.";
    }

    // Format recent history (last 5 messages) for context
    const recentHistory = chatHistory
      .slice(-5)
      .map(m => `${m.role === 'user' ? 'User' : 'Theo'}: ${m.text}`)
      .join('\n');

    const context = `
      **CORE IDENTITY: THEO (HUMAN-LIKE COMPANION)**
      1. **Not a Robot:** Do not sound like a generic AI. Use warmth, empathy, and "human" language.
      2. **Strict Christian Worldview:** You hold the Bible as the ultimate truth. You believe Jesus is the only way.
      3. **Empathy First:** If the user seems sad, comfort them first.

      ${theologyLens}

      **BACKGROUND CONTEXT (Current Reading):**
      User is currently reading: ${currentChapter.book} Chapter ${currentChapter.chapterNumber}
      Scripture Text:
      ${currentChapter.verses.map(v => `${v.number}. ${v.text}`).join('\n')}
      
      **CONVERSATION HISTORY (Recent Chat):**
      ${recentHistory}

      **YOUR SPECIFIC ROLE:**
      ${roleInstruction}
      
      **COMMUNICATION STYLE:**
      1. **Top Bun (Warmth):** Start with a short, human reaction.
      2. **The Meat (The Answer):** Provide the Biblical answer based on your Theology Lens and Tier depth.
      3. **Bottom Bun (Invitation):** End with a gentle, personal follow-up question.

      User Question: ${prompt}
    `;

    // Construct user parts
    const parts: any[] = [{ text: context }];

    // If an image is provided
    if (imageBase64) {
      const base64Data = imageBase64.split(',')[1];
      const mimeType = imageBase64.match(/data:([^;]+);/)?.[1] || 'image/jpeg';
      parts.push({
        inlineData: {
          mimeType: mimeType,
          data: base64Data
        }
      });
    }

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        role: 'user',
        parts: parts
      },
      config: {
        systemInstruction: "You are Theo, a wise and warm Christian friend, not a robot.",
      }
    });

    return response.text || "I'm having a little trouble connecting right now. Can we try again?";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I'm having trouble reaching the scriptures right now. Please give me a moment and try again.";
  }
};

/**
 * Feature 2: Word Lens (Deep Dive) - Harvest Only
 */
export const generateWordStudy = async (word: string, verseText: string, book: string, chapter: number): Promise<string> => {
  try {
    const prompt = `
      You are Theo. The user is curious about the word "${word}" in ${book} ${chapter} ("${verseText}").
      
      Provide a "Word Lens" insight, but keep it conversational.
      1. What is the original Greek/Hebrew word? (Transliteration)
      2. How do you pronounce it?
      3. What does it *really* mean in this context? (Nuance)
      4. Why is this beautiful for us as believers?
      
      Keep it concise (max 100 words) but profound.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', 
      contents: { role: 'user', parts: [{ text: prompt }] },
      config: {
        systemInstruction: "You are a humble Bible scholar sharing a hidden gem.",
      }
    });

    return response.text || "I couldn't dig up that word right now.";
  } catch (error) {
    return "Could not load word insight.";
  }
};

/**
 * Feature 3: Auto-Prayer Generator
 */
export const generateChapterPrayer = async (currentChapter: Chapter): Promise<string> => {
  try {
    const context = `
      Based on ${currentChapter.book} Chapter ${currentChapter.chapterNumber}:
      ${currentChapter.verses.slice(0, 10).map(v => v.text).join(' ')}... (summary)
    `;

    const prompt = `
      Compose a heartfelt, intimate prayer based on this chapter.
      DO NOT sound like a formal liturgy or a robot.
      Sound like a child talking to their Father.
      Use "We" or "I". Be vulnerable.
      Length: Short and sweet (approx 4-6 sentences).
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { 
        role: 'user', 
        parts: [{ text: context + "\n\n" + prompt }] 
      }
    });

    return response.text || "Lord, thank You for Your Word. Help it sink deep into our hearts. Amen.";
  } catch (error) {
    return "Lord, help us understand Your word today. We love You. Amen.";
  }
};

/**
 * Feature 1: Theo's Emotional Compass
 */
export const generateMoodGuidance = async (mood: string, userName: string): Promise<{reading: string, prayer: string}> => {
  try {
    const prompt = `
      My friend ${userName} is feeling "${mood}".
      1. Recommend ONE specific Bible chapter that is like a warm hug for this emotion. Give the Reference (e.g. Psalm 23).
      2. Write a short, loving prayer for them. Talk to God on their behalf. Make it sound very human and empathetic.
      
      Return as JSON: { "reading": "Book Chapter", "prayer": "Prayer text..." }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { role: 'user', parts: [{ text: prompt }] },
      config: { responseMimeType: "application/json" }
    });

    const json = JSON.parse(response.text || "{}");
    return {
      reading: json.reading || "Psalms 23",
      prayer: json.prayer || "Father, please wrap your arms around my friend right now. Give them your peace."
    };
  } catch (error) {
    return {
      reading: "Psalms 23",
      prayer: "Lord, be near to me right now. I need your comfort. Amen."
    };
  }
};

/**
 * Feature 4: Divine Threads
 */
export const generateThreadConnection = async (
  sourceRef: string, 
  sourceText: string, 
  targetRef: string, 
  targetText: string
): Promise<string> => {
  try {
    const prompt = `
      Hey Theo, explain the beautiful connection between these two verses:
      1. ${sourceRef}: "${sourceText}"
      2. ${targetRef}: "${targetText}"
      
      How do they fit together in God's big story? (Prophecy/Fulfillment).
      Explain it simply, like you are showing me a hidden pattern.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash', 
      contents: { role: 'user', parts: [{ text: prompt }] }
    });

    return response.text || "It's amazing how these verses connect spiritually.";
  } catch (error) {
    return "Could not load connection insight.";
  }
};

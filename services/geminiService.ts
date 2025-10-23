import { GoogleGenAI, Modality, Type } from "@google/genai";
import { Card, Question, QuestionType } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    console.warn("API_KEY environment variable not set. AI features will be disabled.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

const shuffleArray = <T>(array: T[]): T[] => {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
};

export const generateCardContent = async (word: string): Promise<{ definition: string; example: string }> => {
    if (!API_KEY) {
        return { 
            definition: "API Key not configured. Please enter manually.", 
            example: "API Key not configured. Please enter manually." 
        };
    }

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Generate a concise definition and an example sentence for the English word: "${word}".`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        definition: {
                            type: Type.STRING,
                            description: "A concise definition of the word.",
                        },
                        example: {
                            type: Type.STRING,
                            description: "An example sentence using the word.",
                        },
                    },
                    required: ["definition", "example"],
                },
            },
        });
        
        const jsonText = response.text.trim();
        const data = JSON.parse(jsonText);
        return data;

    } catch (error) {
        console.error("Error generating card content:", error);
        throw new Error("Failed to generate content from Gemini API.");
    }
};


export const generateAudio = async (text: string): Promise<string | null> => {
     if (!API_KEY) {
        return null;
    }
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        return base64Audio || null;

    } catch (error) {
        console.error("Error generating audio:", error);
        throw new Error("Failed to generate audio from Gemini API.");
    }
};

export const generateImage = async (prompt: string): Promise<string | null> => {
    if (!API_KEY) {
        return null;
    }
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [{ text: prompt }],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        // First, try to find the image data in the response
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return part.inlineData.data;
            }
        }

        // If no image is found, check for a block reason
        if (response.promptFeedback?.blockReason) {
            throw new Error(`Image generation blocked due to safety concerns.`);
        }
        
        // Check if the model responded with text instead of an image
        const textResponse = response.text;
        if (textResponse) {
            // This can happen if the model refuses the prompt for a non-safety reason.
            throw new Error(`The AI responded with text instead of an image.`);
        }

        // If we reach here, the response was successful but empty, which is unexpected.
        return null;

    } catch (error) {
        // Log the full error for debugging, then re-throw.
        console.error("Error during AI image generation:", error);
        throw error;
    }
};

export const generatePracticeQuiz = async (cards: Card[]): Promise<Question[]> => {
    if (!API_KEY) {
        throw new Error("API Key not configured.");
    }
    if (cards.length < 4) {
        throw new Error("Not enough cards to generate a practice quiz. At least 4 cards are needed.");
    }

    const cardData = cards.map(c => ({ word: c.front, definition: c.back, example: c.example }));

    const prompt = `
        Based on the following list of English words, their definitions, and example sentences, create a mixed practice quiz with exactly ${cards.length} questions.
        The quiz should contain a mix of two types of questions:
        1. 'mcq': Multiple-choice questions where the definition is given, and the user must choose the correct word. For each MCQ, provide 4 options: one correct word from the list and three other incorrect words also from the provided list.
        2. 'fill_in_the_blank': A question where the example sentence is provided with the target word replaced by '______', and the user must type the correct word.

        Here is the list of cards:
        ${JSON.stringify(cardData)}

        Generate the questions based on these cards. Ensure you use a variety of cards for the questions.
    `;
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        questions: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    type: { type: Type.STRING, enum: ['mcq', 'fill_in_the_blank'] },
                                    question: { type: Type.STRING },
                                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    answer: { type: Type.STRING },
                                },
                                required: ["type", "question", "answer"],
                            }
                        }
                    },
                    required: ["questions"]
                }
            }
        });

        const jsonText = response.text.trim();
        const data = JSON.parse(jsonText);
        
        const processedQuestions: Question[] = data.questions.map((q: Question) => {
            if (q.type === 'mcq' && q.options) {
                return { ...q, options: shuffleArray(q.options) };
            }
            return q;
        });

        return shuffleArray(processedQuestions);

    } catch (error) {
        console.error("Error generating practice quiz:", error);
        throw new Error("Failed to generate practice quiz from Gemini API.");
    }
};

export const generateTest = async (cards: Card[], questionCount: number, questionTypes: QuestionType[]): Promise<Question[]> => {
    if (!API_KEY) {
        throw new Error("API Key not configured.");
    }
     if (cards.length < questionCount || cards.length < 4) {
        throw new Error("Not enough cards to generate a test.");
    }

    const cardData = cards.map(c => ({ word: c.front, definition: c.back, example: c.example }));

    const prompt = `
        Based on the following list of English flashcards (word, definition, example), create a comprehensive test with exactly ${questionCount} questions.
        The test should include a mix of the following question types: ${questionTypes.join(', ')}.

        Question Type Descriptions:
        1. 'mcq': Multiple-choice question. Provide a definition and ask for the word. Generate 4 options: one correct word from the list, and three incorrect words (distractors) also from the list.
        2. 'fill_in_the_blank': Provide an example sentence with the target word replaced by '______' and ask the user to fill it in.
        3. 'short_answer': Provide a word and ask for its definition. The correct answer should be the definition from the card.

        Flashcard data:
        ${JSON.stringify(cardData)}

        Please generate a varied test using the provided data. Ensure the distractors for MCQs are plausible.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        questions: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    type: { type: Type.STRING, enum: ['mcq', 'fill_in_the_blank', 'short_answer'] },
                                    question: { type: Type.STRING },
                                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    answer: { type: Type.STRING },
                                },
                                required: ["type", "question", "answer"],
                            }
                        }
                    },
                    required: ["questions"]
                }
            }
        });

        const jsonText = response.text.trim();
        const data = JSON.parse(jsonText);
        
        const processedQuestions: Question[] = data.questions.map((q: Question) => {
            if (q.type === 'mcq' && q.options) {
                return { ...q, options: shuffleArray(q.options) };
            }
            return q;
        });

        return shuffleArray(processedQuestions);

    } catch (error) {
        console.error("Error generating test:", error);
        throw new Error("Failed to generate test from Gemini API.");
    }
};
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({apiKey:"AIzaSyCSpoyQ3y83UNB-2rg-RfA7Tl89ZMyAo6U"});

async function main() {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
        {
            role:'user',
            parts: [{text:"what is my name"}]
        },
        {
            role:'model',
            parts:[{text:"I don't have access to personal information about you unless you choose to tell me."}]
        },
        {
            role:'user',
            parts:[{text:"my name is vivek"}]
        }  
    ]
  });
  console.log(response.text);
}

await main();

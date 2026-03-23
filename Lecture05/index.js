import { GoogleGenAI, Type } from "@google/genai";
import readlineSync from "readline-sync";
import "dotenv/config";

// Configure Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_API_KEY,
});

// =====================
// 🔹 TOOL 1: Crypto
// =====================
async function cryptoCurrency({ coin }) {
  const response = await fetch(
    `https://api.coingecko.com/api/v3/coins/markets?vs_currency=inr&ids=${coin}`,
  );
  const data = await response.json();

  if (!data.length) {
    return { error: "Coin not found" };
  }

  return {
    name: data[0].name,
    price_inr: data[0].current_price,
    market_cap: data[0].market_cap,
  };
}

// =====================
// 🔹 TOOL 2: Weather
// =====================
async function weatherInformation({ city }) {
  const response = await fetch(
    `http://api.weatherapi.com/v1/current.json?key=${process.env.WEATHER_API_KEY}&q=${city}&aqi=no`,
  );

  const data = await response.json();

  return {
    location: data.location.name,
    temperature_c: data.current.temp_c,
    condition: data.current.condition.text,
  };
}

// =====================
// 🔹 TOOL DEFINITIONS
// =====================
const cryptoInfo = {
  name: "cryptoCurrency",
  description:
    "Get current price and market details of a cryptocurrency like bitcoin or ethereum",
  parameters: {
    type: Type.OBJECT,
    properties: {
      coin: {
        type: Type.STRING,
        description: "Name of cryptocurrency like bitcoin, ethereum",
      },
    },
    required: ["coin"],
  },
};

const weatherInfo = {
  name: "weatherInformation",
  description: "Get current weather information of a city",
  parameters: {
    type: Type.OBJECT,
    properties: {
      city: {
        type: Type.STRING,
        description: "City name like london, goa, delhi",
      },
    },
    required: ["city"],
  },
};

const tools = [cryptoInfo, weatherInfo];

const toolFunctions = {
  cryptoCurrency,
  weatherInformation,
};

const History = [];

// =====================
// 🔹 AGENT LOOP
// =====================
async function runAgent() {
  while (true) {
    const question = readlineSync.question(
      "\nAsk me anything (type 'exit' to quit): ",
    );

    if (question.toLowerCase() === "exit") {
      console.log("Goodbye 👋");
      break;
    }

    History.push({
      role: "user",
      parts: [{ text: question }],
    });

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: History,
      config: { tools },
    });

    // 🔹 If model wants to call a function
    if (result.functionCalls && result.functionCalls.length > 0) {
      const functionCall = result.functionCalls[0];
      const { name, args } = functionCall;

      const toolResponse = await toolFunctions[name](args);

      // Send function result back to model
      const secondResult = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          ...History,
          {
            role: "model",
            parts: [{ functionCall }],
          },
          {
            role: "user",
            parts: [
              {
                functionResponse: {
                  name,
                  response: { result: toolResponse },
                },
              },
            ],
          },
        ],
      });

      console.log("\n🤖:", secondResult.text);

      History.push({
        role: "model",
        parts: [{ text: secondResult.text }],
      });
    } else {
      console.log("\n🤖:", result.text);

      History.push({
        role: "model",
        parts: [{ text: result.text }],
      });
    }
  }
}

runAgent();

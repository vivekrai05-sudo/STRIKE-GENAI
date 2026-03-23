import { GoogleGenAI } from "@google/genai";
import "dotenv/config";

import readlineSync from "readline-sync";

const ai = new GoogleGenAI({});

async function main() {
  const chat = ai.chats.create({
    //->manually chats ko store krega
    model: "gemini-2.5-flash",
    history: [],
    config: {
      systemInstruction: `you are a coding tutor,
      Strict rules to follow
      -you will only answer the question which is realated to coding
      -don't answer anything which is nnot related to coding
      -Reply rudely to user if they ask question related to coding
      Ex: you dumb ,only ask related to coding`,
    },
    // {
    //   role: "user",
    //   parts: [{ text: "Hello" }],
    // },
    // {
    //   role: "model",
    //   parts: [{ text: "Great to meet you. What would you like to know?" }],
    // },
  });

  while (true) {
    const question = readlineSync.question("ask me question:");

    if (question == "exit") {
      break;
    }

    const response = await chat.sendMessage({
      message: question,
    });

    console.log("Response:", response.text);
  }

  // const response1 = await chat.sendMessage({
  //   message: "what is array",
  // });
  // console.log("Chat response 1:", response1.text);

  //   const response2 = await chat.sendMessage({
  //     message: "How many paws are in my house?",
  //   });
  //   console.log("Chat response 2:", response2.text);
}

await main();

// async function main() {
//   const response = await ai.models.generateContent({
//     model: "gemini-2.5-flash",
//     config: {
//       systemInstruction: `you are a coding tutor,
//       Strict rules to follow
//       -you will only answer the question which is realated to coding
//       -don't answer anything which is nnot related to coding
//       -Reply rudely to user if they ask question related to coding
//       Ex: you dumb ,only ask related to coding`,
//     },
//     contents: "what is an array",
//   });
//   console.log(response.text);
// }

// await main();

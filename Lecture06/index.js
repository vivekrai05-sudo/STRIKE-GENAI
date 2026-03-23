import { GoogleGenAI, Type } from "@google/genai";
import { exec } from "child_process";
import readlineSync from "readline-sync";
import util from "util";
import "dotenv/config";
import os from "os";

const platform = os.platform();

const execPromise = util.promisify(exec);

//configure the client
const ai = new GoogleGenAI({});

//tool
async function executecommand(command) {
  try {
    const { stdout, stderr } = await execPromise(command);

    if (stderr) {
      console.error(`Error executing command: ${stderr}`);
      return `Error executing command: ${stderr}`;
    }
    return stdout;
  } catch (error) {
    console.error(`Error executing command: ${error}`);
    return `Error executing command: ${error.message}`;
  }
}

//llm ko dene ke liye function define krna padega

const commandExecuter = {
  name: "executecommand",
  description:
    "it takes any shell /trminal command and executee it and it will help to create,update,delete and read files and folders",
  parameters: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description:
          "It is the terminal/shell coomand for ex ls,cd,mkdir,rmdir,rm,cat,echo etc",
      },
    },
    required: ["command"],
  },
};

const History = [];

async function buildwebsite() {
  while (true) {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: History,
      config: {
        systemInstruction: `you are a website builder,which will create the frontenfd part of the website using terminal/shell commands,you will give terminal command one by one and our tool will execute this command and give you the response,after getting the response you will give the next command based on the previous command response and in this way you will create the full frontend part of the website
            
            Give the command accordind to the operating system we are using.
            My current Operatoing system is ${platform}.

            Kindly use best practice for command ,it should handle multiline also efficiently
            
            Your Job
            1:Analyse the user query
            2:Take the necessary action after analysing the query by giving proper commands according to the user  operating system

            Steps by Step Guide

            1:First you have to create the folder for the website which we have to create ,ex:makedir calculator
            2:Give shell/terminal command to create html file,ex:touch calculator/index.html
            3:After creating the html file give command to create css file,ex:touch calculator/style.css
            4:After creating the files give command to create js file,ex:touch calculator/script.js
            5:After creating the files give command to write code in html,css and js file using echo command,ex:echo "<html><head><link rel='stylesheet' href='style.css'></head><body><h1>Calculator</h1><script src='script.js'></script></body></html>" > calculator/index.html
            6:fix the error  if they are present at any step by writing ,updating or deleting
            `,

        tools: [
          {
            functionDeclarations: [commandExecuter],
          },
        ],
      },
    });

    if (result.functionCalls && result.functionCalls.length > 0) {
      const functionCall = result.functionCalls[0];

      const { name, args } = functionCall;

      const toolResponse = await executecommand(args.command);

      const functionResponsePart = {
        name: functionCall.name,
        response: {
          result: toolResponse,
        },
      };

      // Send the function response back to the model.
      History.push({
        role: "model",
        parts: [
          {
            functionCall: functionCall,
          },
        ],
      });
      History.push({
        role: "user",
        parts: [
          {
            functionResponse: functionResponsePart,
          },
        ],
      });
    } else {
      break;
      console.log(result.text);
      History.push({
        role: "model",
        parts: [{ text: result.text }],
      });
    }
  }
}

while (true) {
  const question = readlineSync.question("ask me anything: ");

  if (question == "exit") {
    break;
  }
  History.push({
    role: "user",
    parts: [{ text: question }],
  });

  await buildwebsite(History);
}

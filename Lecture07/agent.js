import { GoogleGenAI } from "@google/genai";
import "dotenv/config";
import fs from "fs";
import path from "path";

const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_API_KEY,
});

// ================================
// TOOL FUNCTIONS
// ================================

async function listFiles({ directory }) {
  const files = [];
  const extensions = [".js", ".jsx", ".ts", ".tsx", ".html", ".css"];

  function scan(dir) {
    const items = fs.readdirSync(dir);

    for (const item of items) {
      const fullPath = path.join(dir, item);

      if (
        fullPath.includes("node_modules") ||
        fullPath.includes("dist") ||
        fullPath.includes("build")
      )
        continue;

      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        scan(fullPath);
      } else if (stat.isFile()) {
        if (extensions.includes(path.extname(item))) {
          files.push(fullPath);
        }
      }
    }
  }

  scan(directory);
  return { files };
}

async function readFile({ filePath }) {
  const content = fs.readFileSync(filePath, "utf-8");
  return { content };
}

async function writeFile({ filePath, content }) {
  fs.writeFileSync(filePath, content, "utf-8");
  return { success: true };
}

// ================================
// TOOL DECLARATIONS (FIXED)
// ================================

const toolDeclarations = [
  {
    name: "listFiles",
    description: "List project files",
    parameters: {
      type: "object",
      properties: {
        directory: { type: "string" },
      },
      required: ["directory"],
    },
  },
  {
    name: "readFile",
    description: "Read file content",
    parameters: {
      type: "object",
      properties: {
        filePath: { type: "string" },
      },
      required: ["filePath"],
    },
  },
  {
    name: "writeFile",
    description: "Write file content",
    parameters: {
      type: "object",
      properties: {
        filePath: { type: "string" },
        content: { type: "string" },
      },
      required: ["filePath", "content"],
    },
  },
];

// tool mapping
const toolsMap = {
  listFiles,
  readFile,
  writeFile,
};

// ================================
// MAIN AGENT
// ================================

export async function runAgent(directoryPath) {
  console.log("Scanning:", directoryPath);

  let history = [
    {
      role: "user",
      parts: [{ text: `Analyze project at: ${directoryPath}` }],
    },
  ];

  while (true) {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: history,
      config: {
        systemInstruction: `You are a smart JS code reviewer. Fix issues and improve code.`,
        tools: [
          {
            function_declarations: toolDeclarations,
          },
        ],
      },
    });

    // TEXT RESPONSE
    if (result.candidates?.[0]?.content?.parts) {
      for (const part of result.candidates[0].content.parts) {
        if (part.text) {
          console.log("\n🤖:", part.text);

          history.push({
            role: "model",
            parts: [{ text: part.text }],
          });

          if (
            part.text.toLowerCase().includes("summary") ||
            part.text.toLowerCase().includes("completed")
          ) {
            console.log("✅ DONE");
            return;
          }
        }
      }
    }

    // FUNCTION CALLS
    const calls = result.functionCalls || [];

    if (calls.length === 0) {
      console.log("✅ No more actions");
      return;
    }

    for (const call of calls) {
      const { name, args } = call;

      console.log("⚙️ Running:", name);

      const response = await toolsMap[name](args);

      history.push({
        role: "user",
        parts: [
          {
            text: `Result of ${name}: ${JSON.stringify(response)}`,
          },
        ],
      });
    }
  }
}

// ================================
// RUN
// ================================

const dir = process.argv[2] || ".";
runAgent(dir);

const express = require("express");
const cors = require("cors");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");

const app = express();
app.use(cors());
app.use(express.json());

function runProcess(cmd, args, stdin) {
  return new Promise((resolve) => {
    try {
      // Quote file paths to handle spaces in paths  
      const quotedArgs = args.map(arg => 
        (arg.includes(" ") && !arg.startsWith('"')) ? `"${arg}"` : arg
      );
      
      const proc = spawn(cmd, quotedArgs, { 
        shell: true,
        timeout: 10000,
        stdio: ['pipe', 'pipe', 'pipe']
      });
      
      let stdout = "";
      let stderr = "";

      proc.stdout.on("data", (d) => { stdout += d.toString(); });
      proc.stderr.on("data", (d) => { stderr += d.toString(); });

      if (stdin) {
        proc.stdin.write(stdin);
      }
      proc.stdin.end();

      proc.on("close", (code) => {
        resolve({ stdout, stderr });
      });
      
      proc.on("error", (e) => {
        console.error("❌ Process error:", e.message);
        resolve({ stdout: "", stderr: `Error: ${e.message}` });
      });

      const timeoutRef = setTimeout(() => {
        proc.kill();
        resolve({ stdout, stderr: stderr || "Timeout: 10 seconds exceeded" });
      }, 10000);
      
      proc.on("close", () => clearTimeout(timeoutRef));
    } catch (err) {
      console.error("❌ Spawn error:", err.message);
      resolve({ stdout: "", stderr: `Spawn error: ${err.message}` });
    }
  });
}

app.post("/run", async (req, res) => {
  const { language, code, stdin } = req.body;
  const tmpDir = os.tmpdir();

  console.log(`📝 Running ${language} code...`);

  if (!code) {
    return res.status(400).json({ run: { stdout: "", stderr: "No code provided", output: "" } });
  }

  try {
    let result;

    if (language === "python") {
      const file = path.join(tmpDir, "cf_main.py");
      fs.writeFileSync(file, code, "utf8");
      result = await runProcess("python", [file], stdin);

    } else if (language === "javascript") {
      const file = path.join(tmpDir, "cf_main.js");
      fs.writeFileSync(file, code, "utf8");
      result = await runProcess("node", [file], stdin);

    } else if (language === "c++") {
      const srcFile = path.join(tmpDir, "cf_main.cpp");
      const outFile = path.join(tmpDir, "cf_main.exe");
      fs.writeFileSync(srcFile, code, "utf8");

      // Compile first
      const compile = await runProcess("g++", [srcFile, "-o", outFile], "");
      if (compile.stderr && compile.stderr.trim()) {
        return res.json({ run: { stdout: "", stderr: compile.stderr, output: "" } });
      }
      result = await runProcess(outFile, [], stdin);

    } else if (language === "java") {
      const file = path.join(tmpDir, "Main.java");
      fs.writeFileSync(file, code, "utf8");

      // Compile first
      const compile = await runProcess("javac", [file], "");
      if (compile.stderr && compile.stderr.trim()) {
        return res.json({ run: { stdout: "", stderr: compile.stderr, output: "" } });
      }
      result = await runProcess("java", ["-cp", tmpDir, "Main"], stdin);

    } else {
      return res.status(400).json({ run: { stdout: "", stderr: "Language not supported", output: "" } });
    }

    console.log("✅ stdout:", result.stdout || "(empty)");
    console.log("⚠️  stderr:", result.stderr || "(empty)");
    res.status(200).json({ run: { stdout: result.stdout, stderr: result.stderr, output: result.stdout } });

  } catch (err) {
    console.error("❌ Server error:", err.message);
    res.status(200).json({ run: { stdout: "", stderr: err.message, output: "" } });
  }
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "CodeForge server is running" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found", available: ["/run", "/health"] });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("❌ Unhandled error:", err);
  res.status(200).json({ run: { stdout: "", stderr: `Server error: ${err.message}`, output: "" } });
});

app.listen(3001, () => {
  console.log("\n");
  console.log("✅ Server on http://localhost:3001");
  console.log("🔥 Running code locally on your machine!");
  console.log("✨ CodeForge server is ready...\n");
}).on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error("❌ Port 3001 is already in use!");
    console.error("   Either close the other process or change the port.");
  } else {
    console.error("❌ Server error:", err.message);
  }
  process.exit(1);
});

import { useState, useRef, useEffect } from "react";

const LANGUAGES = [
  {
    name: "Python",
    short: "python",
    pistonLang: "python",
    pistonVersion: "3.10.0",
    icon: "🐍",
    color: "#06D6A0",
    template: `name = input()
print(f"Hello, {name}!")`,
  },
  {
    name: "C++",
    short: "cpp",
    pistonLang: "c++",
    pistonVersion: "10.2.0",
    icon: "⚙️",
    color: "#00B4D8",
    template: `#include <iostream>
using namespace std;

int main() {
    string name;
    cin >> name;
    cout << "Hello, " << name << "!" << endl;
    return 0;
}`,
  },
  {
    name: "Java",
    short: "java",
    pistonLang: "java",
    pistonVersion: "15.0.2",
    icon: "☕",
    color: "#F77F00",
    template: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String name = sc.nextLine();
        System.out.println("Hello, " + name + "!");
    }
}`,
  },
  {
    name: "JavaScript",
    short: "js",
    pistonLang: "javascript",
    pistonVersion: "18.15.0",
    icon: "⚡",
    color: "#FFD166",
    template: `process.stdin.resume();
process.stdin.setEncoding('utf8');
let input = '';
process.stdin.on('data', d => input += d);
process.stdin.on('end', () => {
  const name = input.trim();
  console.log(\`Hello, \${name}!\`);
});`,
  },
];

const T = {
  bg: "#0A0A0F",
  surface: "#13131A",
  card: "#1A1A24",
  border: "#252535",
  text: "#E2E8F0",
  muted: "#64748B",
};

export default function CodeForge() {
  const [selectedLang, setSelectedLang] = useState(LANGUAGES[0]);
  const [code, setCode] = useState(LANGUAGES[0].template);
  const [input, setInput] = useState("World");
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState(null);
  const [activeTab, setActiveTab] = useState("output");
  const [execTime, setExecTime] = useState(null);
  const textareaRef = useRef(null);
  const lineRef = useRef(null);

  // Load saved code from localStorage on component mount
  useEffect(() => {
    const savedCode = localStorage.getItem(`codeforge_code_${selectedLang.short}`);
    if (savedCode) {
      setCode(savedCode);
    } else {
      setCode(selectedLang.template);
    }
  }, [selectedLang.short, selectedLang.template]);

  // Save code to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem(`codeforge_code_${selectedLang.short}`, code);
  }, [code, selectedLang.short]);

  const lineCount = code.split("\n").length;

  const syncScroll = () => {
    if (lineRef.current && textareaRef.current) {
      lineRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const switchLang = (lang) => {
    setSelectedLang(lang);
    setOutput("");
    setStatus(null);
    setExecTime(null);
  };

  const runCode = async () => {
    setRunning(true);
    setOutput("");
    setStatus(null);
    setExecTime(null);
    setActiveTab("output");
    const start = Date.now();

    try {
      const res = await fetch("http://localhost:3001/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: selectedLang.pistonLang,
          version: selectedLang.pistonVersion,
          code,
          stdin: input,
        }),
      });

      const data = await res.json();
      setExecTime(Date.now() - start + " ms");

      if (data.error) {
        setStatus("error");
        setOutput("❌ " + JSON.stringify(data.error));
        setRunning(false);
        return;
      }

      const run = data.run;
      if (!run) {
        setStatus("error");
        setOutput("Unexpected response:\n" + JSON.stringify(data, null, 2));
        setRunning(false);
        return;
      }

      if (run.stderr && run.stderr.trim()) {
        setStatus("error");
        setOutput(run.stderr);
      } else {
        setStatus("success");
        setOutput(run.stdout || run.output || "(no output)");
      }

    } catch (err) {
      setStatus("error");
      setOutput(
        "❌ Cannot connect to proxy server!\n\n" +
        "Open a terminal and run:\n" +
        "  cd codeforge\n" +
        "  node server.cjs\n\n" +
        "Then try again."
      );
    }

    setRunning(false);
  };

  const statusColors = { success: "#06D6A0", error: "#EF4444" };

  return (
    <div style={{
      minHeight: "100vh",
      background: T.bg,
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      color: T.text,
      display: "flex",
      flexDirection: "column",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Orbitron:wght@700;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #13131A; }
        ::-webkit-scrollbar-thumb { background: #252535; border-radius: 3px; }
        .lang-btn { transition: all 0.2s; cursor: pointer; }
        .lang-btn:hover { transform: translateY(-1px); }
        .run-btn { transition: all 0.2s; cursor: pointer; }
        .run-btn:hover:not(:disabled) { transform: scale(1.03); box-shadow: 0 0 24px rgba(124,58,237,0.5); }
        .run-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:translateY(0); } }
        .fade { animation: fadeIn 0.3s ease; }
        textarea:focus { outline: none; }
      `}</style>

      {/* Header */}
      <header style={{
        background: T.surface,
        borderBottom: `1px solid ${T.border}`,
        padding: "12px 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8,
            background: "linear-gradient(135deg, #7C3AED, #2563EB)",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
          }}>⌥</div>
          <div>
            <div style={{
              fontFamily: "'Orbitron', monospace",
              fontSize: 18, fontWeight: 900, letterSpacing: 2,
              background: "linear-gradient(90deg, #A78BFA, #60A5FA)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>CODEFORGE</div>
            <div style={{ fontSize: 10, color: T.muted, letterSpacing: 1 }}>ONLINE COMPILER • PISTON ENGINE</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          {LANGUAGES.map((lang) => (
            <button key={lang.name} className="lang-btn" onClick={() => switchLang(lang)} style={{
              padding: "6px 14px", borderRadius: 6,
              border: `1px solid ${selectedLang.name === lang.name ? lang.color : T.border}`,
              background: selectedLang.name === lang.name ? `${lang.color}20` : "transparent",
              color: selectedLang.name === lang.name ? lang.color : T.muted,
              fontSize: 12, fontWeight: 600, fontFamily: "inherit",
              display: "flex", alignItems: "center", gap: 5,
            }}>
              {lang.icon} {lang.name}
            </button>
          ))}
        </div>

        <button className="run-btn" onClick={runCode} disabled={running} style={{
          padding: "8px 24px", borderRadius: 8, border: "none",
          background: running ? T.border : "linear-gradient(135deg, #7C3AED, #2563EB)",
          color: "#fff", fontSize: 13, fontWeight: 700,
          fontFamily: "inherit", display: "flex", alignItems: "center", gap: 8, letterSpacing: 1,
        }}>
          {running
            ? <><span style={{ display: "inline-block", animation: "spin 1s linear infinite" }}>⟳</span> RUNNING...</>
            : <>▶ RUN</>}
        </button>
      </header>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", height: "calc(100vh - 61px)" }}>

        {/* Editor */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", borderRight: `1px solid ${T.border}` }}>
          <div style={{
            padding: "8px 16px", background: T.card,
            borderBottom: `1px solid ${T.border}`,
            display: "flex", alignItems: "center", gap: 8,
          }}>
            <div style={{ display: "flex", gap: 5 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#FF5F56" }} />
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#FFBD2E" }} />
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#27C93F" }} />
            </div>
            <span style={{ fontSize: 11, color: T.muted, marginLeft: 4 }}>main.{selectedLang.short}</span>
            <span style={{
              marginLeft: "auto", fontSize: 10, color: selectedLang.color,
              background: `${selectedLang.color}15`, padding: "2px 8px", borderRadius: 4,
              border: `1px solid ${selectedLang.color}40`,
            }}>{selectedLang.icon} {selectedLang.name}</span>
          </div>

          <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
            <div ref={lineRef} style={{
              width: 48, background: T.surface, borderRight: `1px solid ${T.border}`,
              padding: "16px 0", overflowY: "hidden", flexShrink: 0, userSelect: "none",
            }}>
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i} style={{
                  height: "1.6em", lineHeight: "1.6em", fontSize: 13,
                  textAlign: "right", paddingRight: 10, color: T.muted, opacity: 0.4,
                }}>{i + 1}</div>
              ))}
            </div>

            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onScroll={syncScroll}
              onKeyDown={(e) => {
                if (e.key === "Tab") {
                  e.preventDefault();
                  const s = e.target.selectionStart;
                  const newCode = code.substring(0, s) + "    " + code.substring(e.target.selectionEnd);
                  setCode(newCode);
                  setTimeout(() => { e.target.selectionStart = e.target.selectionEnd = s + 4; }, 0);
                }
                if (e.ctrlKey && e.key === "Enter") { e.preventDefault(); runCode(); }
              }}
              spellCheck={false}
              style={{
                flex: 1, padding: "16px", fontSize: 13, lineHeight: "1.6em",
                fontFamily: "inherit", background: T.bg, color: T.text,
                caretColor: "#A78BFA", border: "none", outline: "none", resize: "none",
                whiteSpace: "pre", overflowWrap: "normal", overflow: "auto",
              }}
            />
          </div>

          <div style={{
            padding: "4px 16px", borderTop: `1px solid ${T.border}`,
            background: T.surface, display: "flex", justifyContent: "space-between",
            fontSize: 10, color: T.muted,
          }}>
            <span>Ln {lineCount} · {code.length} chars</span>
            <span>Ctrl+Enter to run</span>
          </div>
        </div>

        {/* Right Panel */}
        <div style={{ width: 400, display: "flex", flexDirection: "column", background: T.surface }}>
          <div style={{ padding: 12, borderBottom: `1px solid ${T.border}` }}>
            <div style={{ fontSize: 10, color: T.muted, letterSpacing: 2, marginBottom: 6 }}>
              <span style={{ color: "#06D6A0" }}>▸</span> STDIN / CUSTOM INPUT
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter input here..."
              spellCheck={false}
              style={{
                width: "100%", height: 80, background: T.card,
                border: `1px solid ${T.border}`, borderRadius: 6,
                padding: "8px 10px", color: T.text, fontSize: 13,
                fontFamily: "inherit", resize: "none", outline: "none",
              }}
            />
          </div>

          <div style={{ display: "flex", borderBottom: `1px solid ${T.border}`, padding: "0 12px" }}>
            {["output", "info"].map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{
                padding: "10px 14px", background: "none", border: "none",
                borderBottom: activeTab === tab ? "2px solid #7C3AED" : "2px solid transparent",
                color: activeTab === tab ? T.text : T.muted,
                fontSize: 11, fontWeight: 600, fontFamily: "inherit",
                letterSpacing: 1, textTransform: "uppercase", cursor: "pointer",
              }}>
                {tab === "output" ? "⊞ OUTPUT" : "ℹ INFO"}
              </button>
            ))}
            {status && (
              <div style={{ marginLeft: "auto", alignSelf: "center", fontSize: 11, fontWeight: 700, color: statusColors[status] }}>
                {status === "success" ? "✓ SUCCESS" : "✗ ERROR"}
              </div>
            )}
          </div>

          <div style={{ flex: 1, overflow: "auto", padding: 12 }}>
            {activeTab === "output" && (
              <div className="fade">
                {!output && !running && (
                  <div style={{
                    display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center",
                    paddingTop: 80, color: T.muted, gap: 10,
                  }}>
                    <div style={{ fontSize: 40, opacity: 0.2 }}>▶</div>
                    <div style={{ fontSize: 12, letterSpacing: 1 }}>PRESS RUN TO EXECUTE</div>
                    <div style={{ fontSize: 11, opacity: 0.5 }}>Ctrl+Enter or click RUN</div>
                  </div>
                )}
                {running && (
                  <div style={{
                    display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center",
                    paddingTop: 80, gap: 16, color: T.muted,
                  }}>
                    <div style={{
                      width: 40, height: 40,
                      border: "3px solid #7C3AED", borderTopColor: "transparent",
                      borderRadius: "50%", animation: "spin 0.8s linear infinite",
                    }} />
                    <div style={{ fontSize: 12, letterSpacing: 1 }}>RUNNING...</div>
                  </div>
                )}
                {output && !running && (
                  <pre style={{
                    fontSize: 13, lineHeight: 1.7,
                    color: status === "error" ? "#FCA5A5" : "#E2E8F0",
                    whiteSpace: "pre-wrap", wordBreak: "break-word",
                    background: T.card, padding: 14, borderRadius: 6,
                    border: `1px solid ${status === "error" ? "#EF444440" : "#06D6A040"}`,
                  }}>
                    {output}
                  </pre>
                )}
              </div>
            )}

            {activeTab === "info" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  { label: "Language", value: `${selectedLang.icon} ${selectedLang.name}`, color: selectedLang.color },
                  { label: "Engine", value: "Piston API", color: "#A78BFA" },
                  { label: "Exec Time", value: execTime || "—" },
                  { label: "Lines", value: lineCount },
                  { label: "Characters", value: code.length },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{
                    display: "flex", justifyContent: "space-between",
                    padding: "10px 12px", background: T.card,
                    borderRadius: 6, border: `1px solid ${T.border}`,
                  }}>
                    <span style={{ fontSize: 11, color: T.muted, letterSpacing: 1 }}>{label.toUpperCase()}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: color || T.text }}>{value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{
            padding: "6px 12px", borderTop: `1px solid ${T.border}`,
            display: "flex", justifyContent: "space-between",
            fontSize: 10, color: T.muted,
          }}>
            <span>Piston API • No key needed</span>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{
                width: 6, height: 6, borderRadius: "50%",
                background: running ? "#FBBF24" : "#06D6A0", display: "inline-block",
              }} />
              {running ? "EXECUTING" : "READY"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
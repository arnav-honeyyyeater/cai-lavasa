"use client";

import { useState } from "react";

interface AiToolLogoProps {
  id: string;
  name: string;
  url: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-7 w-7",
  md: "h-10 w-10",
  lg: "h-12 w-12",
};

const DOMAIN_OVERRIDES: Record<string, string> = {
  chatgpt: "chatgpt.com",
  "chatgpt-images": "chatgpt.com",
  "openai-codex": "openai.com",
  "openai-platform": "platform.openai.com",
  "gpt-oss": "openai.com",
  whisper: "openai.com",
  claude: "claude.ai",
  "claude-code": "anthropic.com",
  "anthropic-console": "console.anthropic.com",
  gemini: "gemini.google.com",
  "nano-banana": "gemini.google.com",
  "gemini-code-assist": "codeassist.google",
  "google-veo": "deepmind.google",
  "google-flow": "labs.google",
  "google-ai-studio": "aistudio.google.com",
  "google-colab": "colab.research.google.com",
  "google-vertex-ai": "cloud.google.com",
  notebooklm: "notebooklm.google.com",
  gemma: "ai.google.dev",
  photomath: "photomath.com",
  socratic: "socratic.org",
  "firebase-studio": "firebase.google.com",
  perplexity: "perplexity.ai",
  n8n: "n8n.io",
  elevenlabs: "elevenlabs.io",
  cursor: "cursor.com",
  midjourney: "midjourney.com",
  "github-copilot": "github.com",
  github: "github.com",
  runway: "runwayml.com",
  suno: "suno.com",
  "hugging-face": "huggingface.co",
  huggingchat: "huggingface.co",
  transformers: "huggingface.co",
  diffusers: "huggingface.co",
  gradio: "gradio.app",
  ollama: "ollama.com",
  deepseek: "chat.deepseek.com",
  "deepseek-models": "deepseek.com",
  grok: "grok.com",
  "microsoft-copilot": "copilot.microsoft.com",
  "microsoft-365-copilot": "microsoft.com",
  "microsoft-designer": "designer.microsoft.com",
  "microsoft-foundry": "azure.microsoft.com",
  "power-bi": "powerbi.microsoft.com",
  "meta-ai": "meta.ai",
  llama: "llama.com",
  audiocraft: "ai.meta.com",
  demucs: "ai.meta.com",
  "segment-anything": "ai.meta.com",
  "papers-with-code": "paperswithcode.com",
  "qwen-chat": "chat.qwen.ai",
  qwen: "qwenlm.github.io",
  "le-chat": "chat.mistral.ai",
  "mistral-models": "mistral.ai",
  kimi: "kimi.com",
  poe: "poe.com",
  windsurf: "windsurf.com",
  "amazon-q-developer": "aws.amazon.com",
  "amazon-bedrock": "aws.amazon.com",
  tabnine: "tabnine.com",
  devin: "devin.ai",
  aider: "aider.chat",
  cline: "cline.bot",
  continue: "continue.dev",
  openhands: "all-hands.dev",
  opencode: "opencode.ai",
  "adobe-firefly": "firefly.adobe.com",
  "adobe-podcast": "podcast.adobe.com",
  "adobe-express": "adobe.com",
  flux: "blackforestlabs.ai",
  "stable-diffusion": "stability.ai",
  ideogram: "ideogram.ai",
  "leonardo-ai": "leonardo.ai",
  recraft: "recraft.ai",
  "krea-ai": "krea.ai",
  playground: "playground.com",
  photoroom: "photoroom.com",
  comfyui: "comfy.org",
  "kling-ai": "klingai.com",
  "luma-dream-machine": "lumalabs.ai",
  pika: "pika.art",
  "hailuo-ai": "hailuoai.video",
  higgsfield: "higgsfield.ai",
  heygen: "heygen.com",
  synthesia: "synthesia.io",
  capcut: "capcut.com",
  descript: "descript.com",
  opusclip: "opus.pro",
  udio: "udio.com",
  aiva: "aiva.ai",
  "murf-ai": "murf.ai",
  speechify: "speechify.com",
  krisp: "krisp.ai",
  elicit: "elicit.com",
  consensus: "consensus.app",
  scispace: "scispace.com",
  researchrabbit: "researchrabbit.ai",
  "connected-papers": "connectedpapers.com",
  scite: "scite.ai",
  "semantic-scholar": "semanticscholar.org",
  "wolfram-alpha": "wolframalpha.com",
  "notion-ai": "notion.so",
  grammarly: "grammarly.com",
  quillbot: "quillbot.com",
  jasper: "jasper.ai",
  "copy-ai": "copy.ai",
  writesonic: "writesonic.com",
  wordtune: "wordtune.com",
  "deepl-write": "deepl.com",
  "deepl-translator": "deepl.com",
  "otter-ai": "otter.ai",
  "fireflies-ai": "fireflies.ai",
  "canva-ai": "canva.com",
  gamma: "gamma.app",
  "beautiful-ai": "beautiful.ai",
  "figma-ai": "figma.com",
  "figma-make": "figma.com",
  "napkin-ai": "napkin.ai",
  slidesai: "slidesai.io",
  "plus-ai": "plusdocs.com",
  uizard: "uizard.io",
  make: "make.com",
  zapier: "zapier.com",
  manus: "manus.im",
  dify: "dify.ai",
  flowise: "flowiseai.com",
  langflow: "langflow.org",
  crewai: "crewai.com",
  langchain: "langchain.com",
  llamaindex: "llamaindex.ai",
  botpress: "botpress.com",
  "julius-ai": "julius.ai",
  tableau: "tableau.com",
  datarobot: "datarobot.com",
  "h2o-ai": "h2o.ai",
  knime: "knime.com",
  orange: "orangedatamining.com",
  kaggle: "kaggle.com",
  jupyter: "jupyter.org",
  lovable: "lovable.dev",
  "bolt-new": "bolt.new",
  v0: "v0.dev",
  replit: "replit.com",
  framer: "framer.com",
  "wix-ai": "wix.com",
  durable: "durable.co",
  webflow: "webflow.com",
  flutterflow: "flutterflow.io",
  bubble: "bubble.io",
  pytorch: "pytorch.org",
  tensorflow: "tensorflow.org",
  keras: "keras.io",
  "scikit-learn": "scikit-learn.org",
  opencv: "opencv.org",
  streamlit: "streamlit.io",
  unsloth: "unsloth.ai",
  chroma: "trychroma.com",
  qdrant: "qdrant.tech",
  milvus: "milvus.io",
  "lm-studio": "lmstudio.ai",
  jan: "jan.ai",
  "open-webui": "openwebui.com",
  gpt4all: "nomic.ai",
  anythingllm: "anythingllm.com",
  localai: "localai.io",
  librechat: "librechat.ai",
  openrouter: "openrouter.ai",
  groqcloud: "groq.com",
  "together-ai": "together.ai",
  "fireworks-ai": "fireworks.ai",
  replicate: "replicate.com",
  "fal-ai": "fal.ai",
  "cloudflare-workers-ai": "cloudflare.com",
  khanmigo: "khanacademy.org",
  quizlet: "quizlet.com",
  symbolab: "symbolab.com",
  mathway: "mathway.com",
  magicschool: "magicschool.ai",
  "brisk-teaching": "briskteaching.com",
  diffit: "diffit.me",
  explainpaper: "explainpaper.com",
  "artificial-analysis": "artificialanalysis.ai",
  lmarena: "lmarena.ai",
  livebench: "livebench.ai",
  arxiv: "arxiv.org",
  "the-batch": "deeplearning.ai",
};

function resolveDomain(id: string, url: string): string {
  const override = DOMAIN_OVERRIDES[id];
  if (override) return override;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "openai.com";
  }
}

export function AiToolLogo({
  id,
  name,
  url,
  size = "md",
  className,
}: AiToolLogoProps) {
  const [failed, setFailed] = useState(false);
  const sizeClass = className ?? SIZE_CLASSES[size];
  const domain = resolveDomain(id, url);
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
  const initials = name
    .split(/[\s.-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  if (failed) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center rounded-lg bg-night-950/10 font-display text-xs font-bold tracking-tight text-night-950 ${sizeClass}`}
      >
        {initials || "AI"}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={faviconUrl}
      alt={`${name} logo`}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`rounded-lg object-contain ${sizeClass}`}
    />
  );
}

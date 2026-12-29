export const AI_TOOL_CATEGORIES = [
  "Conversational AI & Assistants",
  "Coding & Software Development",
  "Image Generation & Editing",
  "Video Generation & Editing",
  "Voice, Audio & Music",
  "Research & Academic Learning",
  "Productivity & Content Writing",
  "Presentations & Graphic Design",
  "AI Agents & Automation",
  "Data Analysis & Visualization",
  "Website & App Development",
  "Open-Source & Open-Weight Models",
  "Open-Source Developer Resources",
  "Local AI & Model Hosting",
  "AI APIs & Cloud Platforms",
  "Education & Learning",
  "AI News & Benchmarks",
] as const;

export type AiToolCategory = (typeof AI_TOOL_CATEGORIES)[number];
export type AiPricingType = "Free & Paid" | "Freemium" | "Paid" | "Open Source";
export type AiLicenseType = "Proprietary" | "Open Source" | "Open Weight";
export type AiDeploymentType = "Cloud" | "Local" | "Cloud & Local";

export interface AiToolItem {
  id: string;
  name: string;
  maker: string;
  category: AiToolCategory;
  purpose: string;
  topModel: string;
  recommended: boolean;
  description: string;
  useCases: string[];
  highlights: string[];
  keywords: string[];
  url: string;
  pricing: AiPricingType;
  licenseType: AiLicenseType;
  deployment: AiDeploymentType;
  accent: "night" | "cobalt" | "gold";
}

interface CompactToolSeed {
  id: string;
  name: string;
  maker: string;
  category: AiToolCategory;
  purpose: string;
  topModel: string;
  description: string;
  url: string;
  recommended?: boolean;
  pricing?: AiPricingType;
  licenseType?: AiLicenseType;
  deployment?: AiDeploymentType;
  accent?: "night" | "cobalt" | "gold";
  highlights?: string[];
  useCases?: string[];
  keywords?: string[];
}

function createTool(seed: CompactToolSeed): AiToolItem {
  const accent =
    seed.accent ??
    (seed.category.includes("Open-Source") || seed.category.includes("Local")
      ? "cobalt"
      : seed.recommended
        ? "gold"
        : "night");

  return {
    id: seed.id,
    name: seed.name,
    maker: seed.maker,
    category: seed.category,
    purpose: seed.purpose,
    topModel: seed.topModel,
    recommended: Boolean(seed.recommended),
    description: seed.description,
    useCases: seed.useCases ?? [
      seed.purpose,
      `${seed.category} workflows`,
      `Built with ${seed.topModel}`,
    ],
    highlights: seed.highlights ?? [seed.purpose, seed.topModel, seed.category.split(" ")[0]],
    keywords: seed.keywords ?? [
      seed.name.toLowerCase(),
      seed.maker.toLowerCase(),
      seed.purpose.toLowerCase(),
      seed.category.toLowerCase(),
      seed.topModel.toLowerCase(),
    ],
    url: seed.url,
    pricing: seed.pricing ?? (seed.licenseType === "Open Source" ? "Open Source" : "Freemium"),
    licenseType: seed.licenseType ?? "Proprietary",
    deployment: seed.deployment ?? (seed.licenseType === "Open Source" ? "Cloud & Local" : "Cloud"),
    accent,
  };
}

const RAW_TOOLS: CompactToolSeed[] = [
  // 1. Conversational AI & Assistants
  {
    id: "chatgpt",
    name: "ChatGPT",
    maker: "OpenAI",
    category: "Conversational AI & Assistants",
    purpose: "General-purpose AI",
    topModel: "GPT-5 & o3 Reasoning",
    recommended: true,
    pricing: "Free & Paid",
    accent: "gold",
    description:
      "OpenAI's flagship conversational assistant combining deep step-by-step reasoning, web browsing, file analysis, memory, and multimodal voice/vision interaction.",
    highlights: ["Deep Reasoning", "Web Browsing", "Multimodal", "Memory"],
    useCases: [
      "Complex multi-step reasoning & problem solving",
      "Interactive study, tutoring, and concept breakdown",
      "Brainstorming, drafting, and document Q&A",
    ],
    keywords: ["conversation", "chat", "gpt", "openai", "reasoning", "general ai", "writing", "coding"],
    url: "https://chatgpt.com/",
  },
  {
    id: "claude",
    name: "Claude",
    maker: "Anthropic",
    category: "Conversational AI & Assistants",
    purpose: "Reasoning and writing",
    topModel: "Claude 4.5 Sonnet & Opus",
    recommended: true,
    pricing: "Free & Paid",
    accent: "night",
    description:
      "Designed for complex reasoning, lengthy document analysis, and precision software engineering with structured Artifacts and reliable long-context comprehension.",
    highlights: ["Advanced Coding", "Long Context", "Artifacts", "Deep Reasoning"],
    useCases: [
      "Full-stack feature implementation & refactoring",
      "Lengthy PDF & academic document synthesis",
      "Structured technical writing and analysis",
    ],
    keywords: ["conversation", "coding", "reasoning", "anthropic", "claude", "writing", "documents"],
    url: "https://claude.ai/",
  },
  {
    id: "gemini",
    name: "Gemini",
    maker: "Google",
    category: "Conversational AI & Assistants",
    purpose: "Multimodal assistance",
    topModel: "Gemini 2.5 Pro",
    pricing: "Free & Paid",
    accent: "cobalt",
    description:
      "Processes text, images, documents, audio, and video natively while integrating with Google's ecosystem for research, creativity, and productivity.",
    highlights: ["1M+ Context", "Google Workspace", "Multimodal"],
    url: "https://gemini.google.com/",
  },
  {
    id: "grok",
    name: "Grok",
    maker: "xAI",
    category: "Conversational AI & Assistants",
    purpose: "Conversational AI",
    topModel: "Grok 3",
    pricing: "Free & Paid",
    description:
      "Supports general questions, deep reasoning, and real-time information discovery with live X ecosystem awareness.",
    url: "https://grok.com/",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    maker: "DeepSeek",
    category: "Conversational AI & Assistants",
    purpose: "Reasoning and coding",
    topModel: "DeepSeek-R1 & V3",
    pricing: "Free & Paid",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Specializes in mathematical reasoning, programming, and analytical tasks while releasing downloadable open-weight models.",
    url: "https://chat.deepseek.com/",
  },
  {
    id: "microsoft-copilot",
    name: "Microsoft Copilot",
    maker: "Microsoft",
    category: "Conversational AI & Assistants",
    purpose: "Everyday productivity",
    topModel: "GPT-5 Copilot Engine",
    pricing: "Free & Paid",
    description:
      "AI assistant for information discovery, content creation, and everyday tasks integrated across Microsoft's software ecosystem.",
    url: "https://copilot.microsoft.com/",
  },
  {
    id: "meta-ai",
    name: "Meta AI",
    maker: "Meta",
    category: "Conversational AI & Assistants",
    purpose: "General assistance",
    topModel: "Llama 4",
    pricing: "Free & Paid",
    description:
      "Conversational assistant for answering questions, generating ideas, and creative tasks across supported Meta platforms.",
    url: "https://www.meta.ai/",
  },
  {
    id: "qwen-chat",
    name: "Qwen Chat",
    maker: "Alibaba Cloud",
    category: "Conversational AI & Assistants",
    purpose: "Multilingual AI",
    topModel: "Qwen3 & QwQ",
    pricing: "Free & Paid",
    licenseType: "Open Weight",
    description:
      "Supports multilingual conversations, coding, mathematical reasoning, and multimodal analysis powered by the Qwen model family.",
    url: "https://chat.qwen.ai/",
  },
  {
    id: "le-chat",
    name: "Le Chat",
    maker: "Mistral AI",
    category: "Conversational AI & Assistants",
    purpose: "General assistance",
    topModel: "Mistral Large 2",
    pricing: "Free & Paid",
    description:
      "Fast conversational platform supporting research, document analysis, canvas editing, and Mistral's frontier models.",
    url: "https://chat.mistral.ai/",
  },
  {
    id: "kimi",
    name: "Kimi",
    maker: "Moonshot AI",
    category: "Conversational AI & Assistants",
    purpose: "Long-document analysis",
    topModel: "Kimi k1.5",
    pricing: "Free & Paid",
    description:
      "Designed for extensive document processing, deep reasoning, and synthesis of lengthy academic and technical material.",
    url: "https://www.kimi.com/",
  },
  {
    id: "poe",
    name: "Poe",
    maker: "Quora",
    category: "Conversational AI & Assistants",
    purpose: "Multi-model AI",
    topModel: "Multi-Model Hub",
    description:
      "Provides access to multiple frontier AI models and custom bots through one unified conversational interface.",
    url: "https://poe.com/",
  },
  {
    id: "huggingchat",
    name: "HuggingChat",
    maker: "Hugging Face",
    category: "Conversational AI & Assistants",
    purpose: "Open-model conversations",
    topModel: "Open-Weight Model Hub",
    pricing: "Open Source",
    licenseType: "Open Source",
    description:
      "Open conversational interface for exploring community open-weight AI models and comparing their capabilities.",
    url: "https://huggingface.co/chat/",
  },

  // 2. Coding & Software Development
  {
    id: "cursor",
    name: "Cursor",
    maker: "Anysphere",
    category: "Coding & Software Development",
    purpose: "AI code editor",
    topModel: "Cursor Composer & Multi-Model",
    accent: "cobalt",
    description:
      "AI-native development environment with codebase understanding, predictive tab autocomplete, and multi-file editing.",
    highlights: ["AI Editor", "Multi-Model", "Deep Context"],
    url: "https://cursor.com/",
  },
  {
    id: "github-copilot",
    name: "GitHub Copilot",
    maker: "GitHub / Microsoft",
    category: "Coding & Software Development",
    purpose: "Coding assistant",
    topModel: "Copilot Agent Mode",
    pricing: "Free & Paid",
    description:
      "Generates code suggestions, explains programming concepts, reviews PRs, and assists with debugging inside editors.",
    highlights: ["Pair Programming", "AI Agents", "GitHub Integration"],
    url: "https://github.com/features/copilot",
  },
  {
    id: "claude-code",
    name: "Claude Code",
    maker: "Anthropic",
    category: "Coding & Software Development",
    purpose: "Agentic coding",
    topModel: "Claude 4.5 Sonnet Agent",
    pricing: "Paid",
    description:
      "Terminal and IDE coding agent capable of understanding repositories, editing files, running tests, and handling complex engineering workflows.",
    highlights: ["Terminal Agent", "Repo Context", "Test & Diff"],
    url: "https://www.anthropic.com/claude-code",
  },
  {
    id: "openai-codex",
    name: "OpenAI Codex",
    maker: "OpenAI",
    category: "Coding & Software Development",
    purpose: "Software engineering agent",
    topModel: "Codex-1",
    pricing: "Paid",
    description:
      "Assists developers with implementing features, reviewing code, fixing bugs, and completing repository-level programming tasks.",
    url: "https://openai.com/codex/",
  },
  {
    id: "windsurf",
    name: "Windsurf",
    maker: "Windsurf",
    category: "Coding & Software Development",
    purpose: "AI development environment",
    topModel: "Cascade Agentic Engine",
    description:
      "Combines intelligent code completion with contextual coding agents to help developers navigate and modify complex projects.",
    url: "https://windsurf.com/",
  },
  {
    id: "amazon-q-developer",
    name: "Amazon Q Developer",
    maker: "Amazon Web Services",
    category: "Coding & Software Development",
    purpose: "Cloud development",
    topModel: "Amazon Q Agent",
    description:
      "Supports software development, AWS cloud workflows, code generation, and technical troubleshooting.",
    url: "https://aws.amazon.com/q/developer/",
  },
  {
    id: "gemini-code-assist",
    name: "Gemini Code Assist",
    maker: "Google",
    category: "Coding & Software Development",
    purpose: "Programming assistance",
    topModel: "Gemini 2.5 Code",
    pricing: "Free & Paid",
    description:
      "Provides code generation, explanations, and development support across supported editors and Google Cloud.",
    url: "https://codeassist.google/",
  },
  {
    id: "tabnine",
    name: "Tabnine",
    maker: "Tabnine",
    category: "Coding & Software Development",
    purpose: "Code completion",
    topModel: "Tabnine Enterprise Context",
    description:
      "Context-aware coding assistant focused on developer productivity, privacy-safe suggestions, and enterprise workflows.",
    url: "https://www.tabnine.com/",
  },
  {
    id: "devin",
    name: "Devin",
    maker: "Cognition",
    category: "Coding & Software Development",
    purpose: "Software engineering agent",
    topModel: "Devin 2.0",
    pricing: "Paid",
    description:
      "Autonomous AI software engineering platform designed to plan, build, and execute development tasks across codebases.",
    url: "https://devin.ai/",
  },
  {
    id: "aider",
    name: "Aider",
    maker: "Aider Community",
    category: "Coding & Software Development",
    purpose: "Open-source coding",
    topModel: "Multi-LLM Git Pair Programmer",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Terminal-based AI pair programmer that works with Git repositories and supported language models to modify source code.",
    url: "https://aider.chat/",
  },
  {
    id: "cline",
    name: "Cline",
    maker: "Cline",
    category: "Coding & Software Development",
    purpose: "Open-source coding agent",
    topModel: "Model-Agnostic IDE Agent",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Editor-integrated coding agent that assists with file editing, terminal operations, and multi-step development tasks.",
    url: "https://cline.bot/",
  },
  {
    id: "continue",
    name: "Continue",
    maker: "Continue",
    category: "Coding & Software Development",
    purpose: "Open-source coding assistant",
    topModel: "Custom Cloud & Local LLMs",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Customizable open-source AI development assistant supporting multiple model providers and IDEs.",
    url: "https://www.continue.dev/",
  },
  {
    id: "openhands",
    name: "OpenHands",
    maker: "OpenHands Community",
    category: "Coding & Software Development",
    purpose: "Open-source development agent",
    topModel: "OpenHands Agent Framework",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Open framework for software engineering agents capable of interacting with code, tools, and execution environments.",
    url: "https://github.com/OpenHands/OpenHands",
  },
  {
    id: "opencode",
    name: "OpenCode",
    maker: "OpenCode Community",
    category: "Coding & Software Development",
    purpose: "Terminal coding agent",
    topModel: "Multi-Provider CLI Agent",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Open-source terminal coding assistant with support for multiple AI model providers and repository workflows.",
    url: "https://opencode.ai/",
  },

  // 3. Image Generation & Editing
  {
    id: "nano-banana",
    name: "Google Nano Banana",
    maker: "Google DeepMind",
    category: "Image Generation & Editing",
    purpose: "Image generation and editing",
    topModel: "Nano Banana (Gemini 2.5 Flash Image)",
    recommended: true,
    pricing: "Free & Paid",
    accent: "gold",
    description:
      "Google's flagship image-generation and editing model supporting prompt-based transformations, character consistency, creative compositions, and reference-image workflows.",
    highlights: ["Photo Editing", "Character Consistency", "Fast Render", "Reference Images"],
    useCases: [
      "Photorealistic scene creation & studio portraits",
      "Multi-turn conversational image editing & restyling",
      "Consistent character and product mockups",
    ],
    keywords: [
      "ai image generation",
      "image generation",
      "nano banana",
      "google nano banana",
      "photo editing",
      "text to image",
    ],
    url: "https://gemini.google.com/",
  },
  {
    id: "chatgpt-images",
    name: "ChatGPT Images",
    maker: "OpenAI",
    category: "Image Generation & Editing",
    purpose: "Image generation and editing",
    topModel: "GPT-Image-1",
    pricing: "Free & Paid",
    description:
      "Creates detailed images from natural-language instructions and supports conversational editing of existing visuals.",
    keywords: ["ai image generation", "image generation", "openai", "chatgpt", "editing"],
    url: "https://chatgpt.com/",
  },
  {
    id: "midjourney",
    name: "Midjourney",
    maker: "Midjourney",
    category: "Image Generation & Editing",
    purpose: "Artistic image generation",
    topModel: "Midjourney v7",
    pricing: "Paid",
    description:
      "Produces detailed artistic visuals, illustrations, concept art, and cinematic compositions from text prompts.",
    keywords: ["ai image generation", "image generation", "art", "photography", "midjourney"],
    url: "https://www.midjourney.com/",
  },
  {
    id: "adobe-firefly",
    name: "Adobe Firefly",
    maker: "Adobe",
    category: "Image Generation & Editing",
    purpose: "Professional creative design",
    topModel: "Firefly Image 4",
    description:
      "Generative creative platform supporting image creation, generative fill, visual effects, and Adobe Photoshop workflows.",
    keywords: ["ai image generation", "image generation", "adobe", "photoshop", "editing"],
    url: "https://firefly.adobe.com/",
  },
  {
    id: "flux",
    name: "FLUX",
    maker: "Black Forest Labs",
    category: "Image Generation & Editing",
    purpose: "High-quality image generation",
    topModel: "FLUX.1.1 Pro & Kontext",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Family of generative image models designed for detailed compositions, crisp typography, and creative workflows.",
    keywords: ["ai image generation", "image generation", "flux", "open weight", "text to image"],
    url: "https://blackforestlabs.ai/",
  },
  {
    id: "stable-diffusion",
    name: "Stable Diffusion",
    maker: "Stability AI",
    category: "Image Generation & Editing",
    purpose: "Downloadable image models",
    topModel: "Stable Diffusion 3.5",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Family of downloadable image-generation models supporting deep customization, LoRAs, and local deployment.",
    keywords: ["ai image generation", "image generation", "stable diffusion", "local", "open weight"],
    url: "https://stability.ai/",
  },
  {
    id: "ideogram",
    name: "Ideogram",
    maker: "Ideogram AI",
    category: "Image Generation & Editing",
    purpose: "Typography and graphics",
    topModel: "Ideogram 3.0",
    description:
      "Generates images with accurate integrated text, ideal for posters, branding concepts, and graphic design.",
    keywords: ["ai image generation", "image generation", "typography", "posters", "logos"],
    url: "https://ideogram.ai/",
  },
  {
    id: "leonardo-ai",
    name: "Leonardo AI",
    maker: "Canva / Leonardo.Ai",
    category: "Image Generation & Editing",
    purpose: "Creative asset generation",
    topModel: "Phoenix Foundation Model",
    description:
      "Produces illustrations, game assets, textures, and concept artwork using customizable generation tools.",
    keywords: ["ai image generation", "image generation", "assets", "illustrations"],
    url: "https://leonardo.ai/",
  },
  {
    id: "recraft",
    name: "Recraft",
    maker: "Recraft",
    category: "Image Generation & Editing",
    purpose: "Vector and brand design",
    topModel: "Recraft V3 (SVG & Brand)",
    description:
      "Generates scalable SVG vector graphics, matching icon sets, and visual assets for professional design projects.",
    keywords: ["ai image generation", "image generation", "svg", "vector", "icons"],
    url: "https://www.recraft.ai/",
  },
  {
    id: "krea-ai",
    name: "Krea AI",
    maker: "Krea",
    category: "Image Generation & Editing",
    purpose: "Real-time visual generation",
    topModel: "Krea Real-Time & Upscaler",
    description:
      "Supports interactive real-time image generation, 4K detail enhancement, and creative visual workflows.",
    keywords: ["ai image generation", "image generation", "upscaler", "real-time"],
    url: "https://www.krea.ai/",
  },
  {
    id: "playground",
    name: "Playground",
    maker: "Playground AI",
    category: "Image Generation & Editing",
    purpose: "Graphic creation",
    topModel: "Playground v3",
    description:
      "AI-powered design platform for creating and modifying posters, logos, and visual content.",
    keywords: ["ai image generation", "image generation", "graphic design"],
    url: "https://playground.com/",
  },
  {
    id: "photoroom",
    name: "Photoroom",
    maker: "Photoroom",
    category: "Image Generation & Editing",
    purpose: "Product photography",
    topModel: "Photoroom Instant Studio",
    description:
      "Supports instant background removal, product-image enhancement, and automated visual composition.",
    keywords: ["ai image generation", "image editing", "product photography", "background removal"],
    url: "https://www.photoroom.com/",
  },
  {
    id: "comfyui",
    name: "ComfyUI",
    maker: "Comfy Org / Community",
    category: "Image Generation & Editing",
    purpose: "Open-source visual workflows",
    topModel: "Node-Based Diffusion Engine",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Node-based interface for constructing customizable image, video, and multimedia generation pipelines.",
    keywords: ["ai image generation", "image generation", "comfyui", "local", "open source"],
    url: "https://www.comfy.org/",
  },
  {
    id: "automatic1111",
    name: "AUTOMATIC1111",
    maker: "Open-source Community",
    category: "Image Generation & Editing",
    purpose: "Local image generation",
    topModel: "Stable Diffusion WebUI",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Browser-based interface for running Stable Diffusion models locally with extensions and fine-grained controls.",
    keywords: ["ai image generation", "image generation", "stable diffusion", "local"],
    url: "https://github.com/AUTOMATIC1111/stable-diffusion-webui",
  },
  {
    id: "invokeai",
    name: "InvokeAI",
    maker: "Invoke / Community",
    category: "Image Generation & Editing",
    purpose: "Open-source creative studio",
    topModel: "Invoke Unified Canvas",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Customizable open-source visual studio for generating and inpainting images with diffusion models.",
    keywords: ["ai image generation", "image generation", "open source", "local"],
    url: "https://github.com/invoke-ai/InvokeAI",
  },

  // 4. Video Generation & Editing
  {
    id: "google-veo",
    name: "Google Veo",
    maker: "Google DeepMind",
    category: "Video Generation & Editing",
    purpose: "Cinematic video generation",
    topModel: "Veo 3 with Native Audio",
    recommended: true,
    pricing: "Paid",
    accent: "cobalt",
    description:
      "Generates realistic 1080p+ video sequences from prompts and visual references with native synchronized dialogue, sound effects, and cinematic motion.",
    highlights: ["Native Audio", "1080p+ Cinema", "Physics Motion", "Image-to-Video"],
    useCases: [
      "Short films, promos, and storytelling clips",
      "Synchronized dialogue & foley audio generation",
      "Image-to-video cinematic motion",
    ],
    keywords: ["video generation", "ai video", "veo", "veo 3", "google", "cinema"],
    url: "https://deepmind.google/models/veo/",
  },
  {
    id: "google-flow",
    name: "Google Flow",
    maker: "Google",
    category: "Video Generation & Editing",
    purpose: "AI filmmaking",
    topModel: "Flow + Veo & Imagen",
    pricing: "Paid",
    description:
      "Creative filmmaking platform combining generative video tools with scene-building, camera controls, and storytelling workflows.",
    url: "https://labs.google/fx/tools/flow",
  },
  {
    id: "runway",
    name: "Runway",
    maker: "Runway AI",
    category: "Video Generation & Editing",
    purpose: "Video generation and editing",
    topModel: "Gen-4 & Gen-4 Turbo",
    description:
      "Provides generative video synthesis, motion brushes, consistent characters, and AI-assisted filmmaking tools.",
    url: "https://runwayml.com/",
  },
  {
    id: "kling-ai",
    name: "Kling AI",
    maker: "Kuaishou",
    category: "Video Generation & Editing",
    purpose: "Text-to-video and image-to-video",
    topModel: "Kling 2.0 Master",
    description:
      "Generates fluid animated sequences, human movement, and realistic physics from text or reference images.",
    url: "https://klingai.com/",
  },
  {
    id: "luma-dream-machine",
    name: "Luma Dream Machine",
    maker: "Luma AI",
    category: "Video Generation & Editing",
    purpose: "Cinematic animation",
    topModel: "Ray 2",
    description:
      "Generates dynamic keyframe-to-keyframe video sequences and smooth camera arcs from images and text.",
    url: "https://lumalabs.ai/dream-machine",
  },
  {
    id: "pika",
    name: "Pika",
    maker: "Pika Labs",
    category: "Video Generation & Editing",
    purpose: "Creative video generation",
    topModel: "Pika 2.2",
    description:
      "Creates short AI-generated clips, Pikaffects, and visual transformations using simple prompts.",
    url: "https://pika.art/",
  },
  {
    id: "hailuo-ai",
    name: "Hailuo AI",
    maker: "MiniMax",
    category: "Video Generation & Editing",
    purpose: "Video generation",
    topModel: "MiniMax Video-01",
    description:
      "Generates expressive short video sequences from textual descriptions and image references.",
    url: "https://hailuoai.video/",
  },
  {
    id: "higgsfield",
    name: "Higgsfield",
    maker: "Higgsfield AI",
    category: "Video Generation & Editing",
    purpose: "Cinematic visual effects",
    topModel: "Higgsfield Camera Control",
    description:
      "Focuses on creative video generation, dynamic camera movements, and stylized visual storytelling.",
    url: "https://higgsfield.ai/",
  },
  {
    id: "heygen",
    name: "HeyGen",
    maker: "HeyGen",
    category: "Video Generation & Editing",
    purpose: "AI avatar videos",
    topModel: "Avatar IV & Video Translate",
    description:
      "Creates presenter-style videos using digital avatars, generated speech, and multilingual lip-synced translation.",
    url: "https://www.heygen.com/",
  },
  {
    id: "synthesia",
    name: "Synthesia",
    maker: "Synthesia",
    category: "Video Generation & Editing",
    purpose: "Educational and corporate videos",
    topModel: "Expressive Avatars",
    pricing: "Paid",
    description:
      "Produces avatar-based presentations suitable for instructional content, training, and campus communication.",
    url: "https://www.synthesia.io/",
  },
  {
    id: "capcut",
    name: "CapCut",
    maker: "ByteDance",
    category: "Video Generation & Editing",
    purpose: "AI video editing",
    topModel: "CapCut Smart Edit",
    description:
      "Combines traditional video editing with automated captions, background removal, and intelligent creative features.",
    url: "https://www.capcut.com/",
  },
  {
    id: "descript",
    name: "Descript",
    maker: "Descript",
    category: "Video Generation & Editing",
    purpose: "Audio and video editing",
    topModel: "Underlord Studio Sound",
    description:
      "Enables transcript-based video and podcast editing, filler-word removal, and AI-assisted production.",
    url: "https://www.descript.com/",
  },
  {
    id: "opusclip",
    name: "OpusClip",
    maker: "OpusClip",
    category: "Video Generation & Editing",
    purpose: "Short-form video editing",
    topModel: "ClipAnything AI",
    description:
      "Identifies highlights from longer talks and transforms them into captioned short-form clips.",
    url: "https://www.opus.pro/",
  },
  {
    id: "wan",
    name: "Wan",
    maker: "Alibaba",
    category: "Video Generation & Editing",
    purpose: "Open-weight video generation",
    topModel: "Wan 2.1",
    pricing: "Open Source",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Family of downloadable open-weight video-generation models for research, local experimentation, and custom pipelines.",
    url: "https://github.com/Wan-Video",
  },
  {
    id: "hunyuanvideo",
    name: "HunyuanVideo",
    maker: "Tencent",
    category: "Video Generation & Editing",
    purpose: "Open-weight video generation",
    topModel: "HunyuanVideo 13B",
    pricing: "Open Source",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Open-weight video-generation model project providing downloadable weights for developers and researchers.",
    url: "https://github.com/Tencent-Hunyuan/HunyuanVideo",
  },

  // 5. Voice, Audio & Music
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    maker: "ElevenLabs",
    category: "Voice, Audio & Music",
    purpose: "AI voice generation",
    topModel: "Eleven v3 & Conversational AI",
    recommended: true,
    accent: "night",
    description:
      "Generates lifelike speech, multilingual narration, voice cloning, dubbing, and real-time interactive voice agents.",
    highlights: ["Voice Cloning", "Multilingual Dubbing", "Real-Time Agents", "SFX"],
    useCases: [
      "Natural narration & audiobook voiceovers",
      "Multilingual video dubbing and voice cloning",
      "Real-time interactive voice agents",
    ],
    keywords: ["voice", "audio", "tts", "speech", "voice generation", "elevenlabs", "dubbing"],
    url: "https://elevenlabs.io/",
  },
  {
    id: "suno",
    name: "Suno",
    maker: "Suno",
    category: "Voice, Audio & Music",
    purpose: "Music generation",
    topModel: "Suno v4.5",
    description:
      "Creates original musical compositions with vocals and full instrumentation from text instructions.",
    url: "https://suno.com/",
  },
  {
    id: "udio",
    name: "Udio",
    maker: "Udio",
    category: "Voice, Audio & Music",
    purpose: "Music creation",
    topModel: "Udio v1.5",
    description:
      "AI-powered music composition platform supporting section-by-section arrangement and stem downloads.",
    url: "https://www.udio.com/",
  },
  {
    id: "aiva",
    name: "AIVA",
    maker: "AIVA Technologies",
    category: "Voice, Audio & Music",
    purpose: "Music composition",
    topModel: "AIVA Orchestral Engine",
    description:
      "Generates instrumental compositions and soundtracks for creative projects, presentations, and multimedia.",
    url: "https://www.aiva.ai/",
  },
  {
    id: "murf-ai",
    name: "Murf AI",
    maker: "Murf AI",
    category: "Voice, Audio & Music",
    purpose: "Voiceovers",
    topModel: "Murf Speech Gen 2",
    description:
      "Produces studio-quality generated narration for educational videos, presentations, and e-learning.",
    url: "https://murf.ai/",
  },
  {
    id: "speechify",
    name: "Speechify",
    maker: "Speechify",
    category: "Voice, Audio & Music",
    purpose: "Text-to-speech",
    topModel: "Speechify Natural Reader",
    description:
      "Converts PDFs, articles, and written material into natural spoken audio for accessible reading.",
    url: "https://speechify.com/",
  },
  {
    id: "adobe-podcast",
    name: "Adobe Podcast",
    maker: "Adobe",
    category: "Voice, Audio & Music",
    purpose: "Audio enhancement",
    topModel: "Enhance Speech v2",
    description:
      "Removes room echo and background noise from speech recordings for studio-grade podcast production.",
    url: "https://podcast.adobe.com/",
  },
  {
    id: "krisp",
    name: "Krisp",
    maker: "Krisp",
    category: "Voice, Audio & Music",
    purpose: "Noise cancellation",
    topModel: "Krisp Voice Isolation",
    description:
      "Uses real-time AI to eliminate background noise and echo during online meetings and calls.",
    url: "https://krisp.ai/",
  },
  {
    id: "whisper",
    name: "Whisper",
    maker: "OpenAI",
    category: "Voice, Audio & Music",
    purpose: "Open-source speech recognition",
    topModel: "Whisper Large v3",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Converts speech into text with high accuracy across multilingual transcription and translation workflows.",
    url: "https://github.com/openai/whisper",
  },
  {
    id: "audiocraft",
    name: "AudioCraft",
    maker: "Meta AI",
    category: "Voice, Audio & Music",
    purpose: "Audio generation research",
    topModel: "MusicGen & AudioGen",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Open-source research framework containing models and tools for generating music and sound effects from text.",
    url: "https://github.com/facebookresearch/audiocraft",
  },
  {
    id: "demucs",
    name: "Demucs",
    maker: "Meta AI",
    category: "Voice, Audio & Music",
    purpose: "Open-source audio separation",
    topModel: "Hybrid Transformer Demucs",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Separates musical recordings cleanly into vocals, drums, bass, and instrumental stems.",
    url: "https://github.com/facebookresearch/demucs",
  },

  // 6. Research & Academic Learning
  {
    id: "perplexity",
    name: "Perplexity",
    maker: "Perplexity AI",
    category: "Research & Academic Learning",
    purpose: "AI-powered research",
    topModel: "Sonar Reasoning Pro & Deep Research",
    recommended: true,
    pricing: "Free & Paid",
    accent: "cobalt",
    description:
      "Combines real-time conversational search with inline citations and autonomous Deep Research synthesis dossiers.",
    highlights: ["Inline Citations", "Deep Research", "Live Web", "Academic Mode"],
    useCases: [
      "Fact-checked literature & topic exploration",
      "Autonomous Deep Research synthesis reports",
      "Academic & market source verification",
    ],
    keywords: ["research", "search", "citations", "perplexity", "deep research", "academic"],
    url: "https://www.perplexity.ai/",
  },
  {
    id: "notebooklm",
    name: "NotebookLM",
    maker: "Google",
    category: "Research & Academic Learning",
    purpose: "Source-based learning",
    topModel: "Gemini 2.5 Grounding & Audio",
    recommended: true,
    pricing: "Free & Paid",
    accent: "gold",
    description:
      "Analyzes your uploaded PDFs, slides, and sources to generate grounded explanations, study guides, mind maps, and podcast-style Audio Overviews.",
    highlights: ["Source Grounded", "Audio Overviews", "Mind Maps", "Exact Citations"],
    useCases: [
      "Exam prep & cited Q&A over course PDFs",
      "Generating Audio Overviews from research papers",
      "Organizing project knowledge bases",
    ],
    keywords: ["research", "study", "notebooklm", "pdf", "audio overview", "learning"],
    url: "https://notebooklm.google.com/",
  },
  {
    id: "elicit",
    name: "Elicit",
    maker: "Elicit",
    category: "Research & Academic Learning",
    purpose: "Scientific research",
    topModel: "Elicit Systematic Review",
    description:
      "Searches peer-reviewed papers, extracts methodology and findings into structured matrices, and accelerates literature reviews.",
    url: "https://elicit.com/",
  },
  {
    id: "consensus",
    name: "Consensus",
    maker: "Consensus",
    category: "Research & Academic Learning",
    purpose: "Scientific search",
    topModel: "Consensus Meter",
    description:
      "Searches peer-reviewed academic literature and visualizes scientific agreement across published studies.",
    url: "https://consensus.app/",
  },
  {
    id: "scispace",
    name: "SciSpace",
    maker: "Typeset / SciSpace",
    category: "Research & Academic Learning",
    purpose: "Research paper analysis",
    topModel: "SciSpace Copilot",
    description:
      "Explains technical research papers, equations, academic terminology, and complex scientific concepts.",
    url: "https://scispace.com/",
  },
  {
    id: "researchrabbit",
    name: "ResearchRabbit",
    maker: "ResearchRabbit",
    category: "Research & Academic Learning",
    purpose: "Literature discovery",
    topModel: "Citation Graph Explorer",
    pricing: "Free & Paid",
    description:
      "Visualizes connections between academic publications, co-authors, and related scientific work.",
    url: "https://www.researchrabbit.ai/",
  },
  {
    id: "connected-papers",
    name: "Connected Papers",
    maker: "Connected Papers",
    category: "Research & Academic Learning",
    purpose: "Research visualization",
    topModel: "Similarity Citation Graph",
    description:
      "Creates visual force-directed maps of related scientific publications for fast literature exploration.",
    url: "https://www.connectedpapers.com/",
  },
  {
    id: "scite",
    name: "Scite",
    maker: "Research Solutions",
    category: "Research & Academic Learning",
    purpose: "Citation analysis",
    topModel: "Smart Citations",
    description:
      "Shows whether scientific papers have been supported, mentioned, or contrasted by subsequent research.",
    url: "https://scite.ai/",
  },
  {
    id: "semantic-scholar",
    name: "Semantic Scholar",
    maker: "Allen Institute for AI",
    category: "Research & Academic Learning",
    purpose: "Academic search",
    topModel: "Semantic Reader & TLDR",
    pricing: "Free & Paid",
    description:
      "AI-assisted scientific literature search engine with instant TLDR summaries and citation exploration.",
    url: "https://www.semanticscholar.org/",
  },
  {
    id: "wolfram-alpha",
    name: "Wolfram Alpha",
    maker: "Wolfram Research",
    category: "Research & Academic Learning",
    purpose: "Computational knowledge",
    topModel: "Wolfram Symbolic Engine",
    description:
      "Provides exact computational answers for calculus, statistics, physics, chemistry, and structured data.",
    url: "https://www.wolframalpha.com/",
  },
  {
    id: "storm",
    name: "STORM",
    maker: "Stanford University",
    category: "Research & Academic Learning",
    purpose: "Research synthesis",
    topModel: "Stanford STORM Pipeline",
    pricing: "Open Source",
    licenseType: "Open Source",
    description:
      "Stanford research system for automated multi-perspective topic investigation and Wikipedia-style synthesis.",
    url: "https://storm.genie.stanford.edu/",
  },

  // 7. Productivity & Content Writing
  {
    id: "notion-ai",
    name: "Notion AI",
    maker: "Notion Labs",
    category: "Productivity & Content Writing",
    purpose: "Workspace productivity",
    topModel: "Notion Q&A & Writer",
    pricing: "Paid",
    description:
      "Integrates AI directly into docs, wikis, and meeting notes for summarization and team knowledge retrieval.",
    url: "https://www.notion.com/product/ai",
  },
  {
    id: "grammarly",
    name: "Grammarly",
    maker: "Grammarly / Superhuman",
    category: "Productivity & Content Writing",
    purpose: "Writing improvement",
    topModel: "Grammarly Context Engine",
    description:
      "Provides grammar correction, clarity rewrites, tone guidance, and citation polishing across apps.",
    url: "https://www.grammarly.com/",
  },
  {
    id: "quillbot",
    name: "QuillBot",
    maker: "Learneo",
    category: "Productivity & Content Writing",
    purpose: "Paraphrasing and writing",
    topModel: "QuillBot Paraphraser & Flow",
    description:
      "Supports paraphrasing, grammar checks, summarization, and academic writing refinement.",
    url: "https://quillbot.com/",
  },
  {
    id: "jasper",
    name: "Jasper",
    maker: "Jasper AI",
    category: "Productivity & Content Writing",
    purpose: "Marketing content",
    topModel: "Jasper Brand Voice",
    pricing: "Paid",
    description:
      "Generates and organizes brand-consistent written content for campaigns and communications.",
    url: "https://www.jasper.ai/",
  },
  {
    id: "copy-ai",
    name: "Copy.ai",
    maker: "Copy.ai",
    category: "Productivity & Content Writing",
    purpose: "Business content",
    topModel: "GTM AI Workflows",
    description:
      "Supports automated content generation and go-to-market business communication workflows.",
    url: "https://www.copy.ai/",
  },
  {
    id: "writesonic",
    name: "Writesonic",
    maker: "Writesonic",
    category: "Productivity & Content Writing",
    purpose: "Content creation",
    topModel: "Chatsonic & SEO Writer",
    description:
      "Provides AI-assisted article writing, marketing copy, and search optimization tools.",
    url: "https://writesonic.com/",
  },
  {
    id: "wordtune",
    name: "Wordtune",
    maker: "AI21 Labs",
    category: "Productivity & Content Writing",
    purpose: "Writing refinement",
    topModel: "AI21 Rewrite Engine",
    description:
      "Suggests clearer phrasing, sentence alternatives, and concise summaries for written drafts.",
    url: "https://www.wordtune.com/",
  },
  {
    id: "deepl-write",
    name: "DeepL Write",
    maker: "DeepL",
    category: "Productivity & Content Writing",
    purpose: "Language improvement",
    topModel: "DeepL Editorial LLM",
    description:
      "Refines written communication with high-precision grammar, vocabulary, and style improvements.",
    url: "https://www.deepl.com/write",
  },
  {
    id: "deepl-translator",
    name: "DeepL Translator",
    maker: "DeepL",
    category: "Productivity & Content Writing",
    purpose: "Language translation",
    topModel: "DeepL Next-Gen NMT",
    description:
      "AI-powered translation platform supporting nuanced multilingual documents and communication.",
    url: "https://www.deepl.com/translator",
  },
  {
    id: "otter-ai",
    name: "Otter.ai",
    maker: "Otter.ai",
    category: "Productivity & Content Writing",
    purpose: "Meeting transcription",
    topModel: "OtterPilot Meeting Agent",
    description:
      "Generates real-time meeting and lecture transcripts, summaries, and searchable action items.",
    url: "https://otter.ai/",
  },
  {
    id: "fireflies-ai",
    name: "Fireflies.ai",
    maker: "Fireflies.ai",
    category: "Productivity & Content Writing",
    purpose: "Meeting productivity",
    topModel: "Fred Meeting Assistant",
    description:
      "Transcribes meetings across video platforms and extracts summaries, decisions, and action items.",
    url: "https://fireflies.ai/",
  },
  {
    id: "microsoft-365-copilot",
    name: "Microsoft 365 Copilot",
    maker: "Microsoft",
    category: "Productivity & Content Writing",
    purpose: "Office productivity",
    topModel: "Microsoft 365 Copilot",
    pricing: "Paid",
    description:
      "Embeds AI assistance directly inside Word, Excel, PowerPoint, Outlook, and Teams.",
    url: "https://www.microsoft.com/microsoft-365/copilot",
  },

  // 8. Presentations & Graphic Design
  {
    id: "canva-ai",
    name: "Canva AI",
    maker: "Canva",
    category: "Presentations & Graphic Design",
    purpose: "Graphic design",
    topModel: "Magic Studio",
    description:
      "Combines AI-assisted design, image generation, and layout tools for presentations, posters, and social media.",
    url: "https://www.canva.com/ai/",
  },
  {
    id: "gamma",
    name: "Gamma",
    maker: "Gamma",
    category: "Presentations & Graphic Design",
    purpose: "Presentation generation",
    topModel: "Gamma Deck Engine",
    description:
      "Converts ideas and outlines into visually structured presentation decks, documents, and webpages.",
    url: "https://gamma.app/",
  },
  {
    id: "beautiful-ai",
    name: "Beautiful.ai",
    maker: "Beautiful.ai",
    category: "Presentations & Graphic Design",
    purpose: "Professional presentations",
    topModel: "Smart Slide Designer",
    pricing: "Paid",
    description:
      "Automates presentation formatting and slide layouts using intelligent design templates.",
    url: "https://www.beautiful.ai/",
  },
  {
    id: "figma-ai",
    name: "Figma AI",
    maker: "Figma",
    category: "Presentations & Graphic Design",
    purpose: "UI/UX design",
    topModel: "Figma Design & First Draft",
    description:
      "Supports interface design, prototyping, and creative workflows through native AI-assisted design tools.",
    url: "https://www.figma.com/ai/",
  },
  {
    id: "microsoft-designer",
    name: "Microsoft Designer",
    maker: "Microsoft",
    category: "Presentations & Graphic Design",
    purpose: "Graphic creation",
    topModel: "Designer Studio",
    pricing: "Free & Paid",
    description:
      "Generates visual designs, social media graphics, and creative layouts from natural-language prompts.",
    url: "https://designer.microsoft.com/",
  },
  {
    id: "adobe-express",
    name: "Adobe Express",
    maker: "Adobe",
    category: "Presentations & Graphic Design",
    purpose: "Digital content design",
    topModel: "Express + Firefly",
    description:
      "Provides AI-assisted templates, quick edits, and visual content creation for multimedia projects.",
    url: "https://www.adobe.com/express/",
  },
  {
    id: "napkin-ai",
    name: "Napkin AI",
    maker: "Napkin AI",
    category: "Presentations & Graphic Design",
    purpose: "Diagram generation",
    topModel: "Napkin Visual Synthesizer",
    description:
      "Transforms written explanations into clean diagrams, flowcharts, and conceptual visuals.",
    url: "https://www.napkin.ai/",
  },
  {
    id: "slidesai",
    name: "SlidesAI",
    maker: "SlidesAI",
    category: "Presentations & Graphic Design",
    purpose: "Slide generation",
    topModel: "SlidesAI Google Slides Add-on",
    description:
      "Converts written outlines into structured presentation slides inside Google Slides and PowerPoint.",
    url: "https://www.slidesai.io/",
  },
  {
    id: "plus-ai",
    name: "Plus AI",
    maker: "Plus AI",
    category: "Presentations & Graphic Design",
    purpose: "Presentation assistance",
    topModel: "Plus Presentation Co-Author",
    description:
      "Generates and edits presentation decks directly within Google Slides and PowerPoint.",
    url: "https://www.plusdocs.com/",
  },
  {
    id: "uizard",
    name: "Uizard",
    maker: "Miro / Uizard",
    category: "Presentations & Graphic Design",
    purpose: "UI prototyping",
    topModel: "Autodesigner 2.0",
    description:
      "Transforms sketches, screenshots, and prompts into interactive UI concepts and prototypes.",
    url: "https://uizard.io/",
  },

  // 9. AI Agents & Automation
  {
    id: "n8n",
    name: "n8n",
    maker: "n8n",
    category: "AI Agents & Automation",
    purpose: "Workflow automation",
    topModel: "n8n AI Agent & Workflow Nodes",
    recommended: true,
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    accent: "night",
    description:
      "Connects 400+ applications, APIs, vector stores, and AI models through visual workflows with self-hosting and custom agent logic.",
    highlights: ["Visual Agents", "Self-Hostable", "400+ Integrations", "RAG Nodes"],
    useCases: [
      "Building custom multi-tool AI agents",
      "Automating email, CRM, and Slack pipelines",
      "Self-hosted RAG and webhook automations",
    ],
    keywords: ["agents", "automation", "workflow", "n8n", "rag", "open source"],
    url: "https://n8n.io/",
  },
  {
    id: "make",
    name: "Make",
    maker: "Celonis / Make",
    category: "AI Agents & Automation",
    purpose: "No-code automation",
    topModel: "Make AI Scenarios",
    description:
      "Visual automation platform for connecting applications, APIs, and multi-step business workflows.",
    url: "https://www.make.com/",
  },
  {
    id: "zapier",
    name: "Zapier",
    maker: "Zapier",
    category: "AI Agents & Automation",
    purpose: "Application automation",
    topModel: "Zapier Agents & Central",
    description:
      "Connects 7,000+ cloud apps and AI services to automate repetitive digital workflows.",
    url: "https://zapier.com/",
  },
  {
    id: "manus",
    name: "Manus",
    maker: "Manus",
    category: "AI Agents & Automation",
    purpose: "General-purpose AI agents",
    topModel: "Manus Autonomous Agent",
    description:
      "Autonomous agent platform designed to execute multi-step research, browser, and content tasks.",
    url: "https://manus.im/",
  },
  {
    id: "dify",
    name: "Dify",
    maker: "LangGenius",
    category: "AI Agents & Automation",
    purpose: "AI application workflows",
    topModel: "Dify LLMOps Studio",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Visual open-source platform for building LLM apps, RAG knowledge bases, and intelligent agent workflows.",
    url: "https://dify.ai/",
  },
  {
    id: "flowise",
    name: "Flowise",
    maker: "Flowise",
    category: "AI Agents & Automation",
    purpose: "Visual AI development",
    topModel: "Flowise Agent Canvas",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Low-code drag-and-drop platform for building customized LLM orchestration and agent flows.",
    url: "https://flowiseai.com/",
  },
  {
    id: "langflow",
    name: "Langflow",
    maker: "DataStax / IBM",
    category: "AI Agents & Automation",
    purpose: "Open-source AI workflows",
    topModel: "Langflow Visual Builder",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Open-source visual framework for constructing AI applications and connecting models with data.",
    url: "https://www.langflow.org/",
  },
  {
    id: "crewai",
    name: "CrewAI",
    maker: "CrewAI",
    category: "AI Agents & Automation",
    purpose: "Multi-agent systems",
    topModel: "CrewAI Flows",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Framework for coordinating multiple AI agents with specialized roles and collaborative task execution.",
    url: "https://www.crewai.com/",
  },
  {
    id: "langchain",
    name: "LangChain",
    maker: "LangChain",
    category: "AI Agents & Automation",
    purpose: "AI application development",
    topModel: "LangChain & LangSmith",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Developer framework and ecosystem for connecting language models with tools, memory, and application logic.",
    url: "https://www.langchain.com/",
  },
  {
    id: "langgraph",
    name: "LangGraph",
    maker: "LangChain",
    category: "AI Agents & Automation",
    purpose: "Agent orchestration",
    topModel: "LangGraph Stateful Runtime",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Open-source framework for constructing stateful, cyclical, multi-step AI agent workflows.",
    url: "https://github.com/langchain-ai/langgraph",
  },
  {
    id: "autogen",
    name: "AutoGen",
    maker: "Microsoft",
    category: "AI Agents & Automation",
    purpose: "Multi-agent research",
    topModel: "AutoGen v0.4",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Microsoft open-source framework for developing multi-agent conversation and collaboration systems.",
    url: "https://github.com/microsoft/autogen",
  },
  {
    id: "autogpt",
    name: "AutoGPT",
    maker: "Significant Gravitas",
    category: "AI Agents & Automation",
    purpose: "Autonomous agents",
    topModel: "AutoGPT Platform",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Community-driven open-source platform for building and running automated AI agent workflows.",
    url: "https://github.com/Significant-Gravitas/AutoGPT",
  },
  {
    id: "llamaindex",
    name: "LlamaIndex",
    maker: "LlamaIndex",
    category: "AI Agents & Automation",
    purpose: "Knowledge-based AI agents",
    topModel: "LlamaIndex & LlamaParse",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Data framework for connecting LLMs to external documents, structured databases, and RAG pipelines.",
    url: "https://www.llamaindex.ai/",
  },
  {
    id: "botpress",
    name: "Botpress",
    maker: "Botpress",
    category: "AI Agents & Automation",
    purpose: "Chatbot development",
    topModel: "Botpress Autonomous Nodes",
    description:
      "Platform for building, deploying, and managing conversational assistants and support agents.",
    url: "https://botpress.com/",
  },

  // 10. Data Analysis & Visualization
  {
    id: "julius-ai",
    name: "Julius AI",
    maker: "Julius AI",
    category: "Data Analysis & Visualization",
    purpose: "Data analysis",
    topModel: "Julius Statistical Analyst",
    description:
      "Enables natural-language analysis of spreadsheets and datasets, running Python/R stats and charts.",
    url: "https://julius.ai/",
  },
  {
    id: "tableau",
    name: "Tableau",
    maker: "Salesforce",
    category: "Data Analysis & Visualization",
    purpose: "Business intelligence",
    topModel: "Tableau Pulse & Einstein",
    pricing: "Paid",
    description:
      "Combines interactive visual dashboards and AI-assisted analytics to explore and communicate insights.",
    url: "https://www.tableau.com/",
  },
  {
    id: "power-bi",
    name: "Power BI",
    maker: "Microsoft",
    category: "Data Analysis & Visualization",
    purpose: "Data visualization",
    topModel: "Power BI Copilot",
    description:
      "Supports business analytics, interactive reports, and AI-assisted exploration of organizational data.",
    url: "https://powerbi.microsoft.com/",
  },
  {
    id: "datarobot",
    name: "DataRobot",
    maker: "DataRobot",
    category: "Data Analysis & Visualization",
    purpose: "Automated machine learning",
    topModel: "DataRobot AutoML",
    pricing: "Paid",
    description:
      "Enterprise platform for developing, evaluating, and deploying predictive ML models.",
    url: "https://www.datarobot.com/",
  },
  {
    id: "h2o-ai",
    name: "H2O.ai",
    maker: "H2O.ai",
    category: "Data Analysis & Visualization",
    purpose: "Automated AI development",
    topModel: "H2O Driverless AI",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Provides open-source machine-learning frameworks and automated model development for data science.",
    url: "https://h2o.ai/",
  },
  {
    id: "knime",
    name: "KNIME",
    maker: "KNIME",
    category: "Data Analysis & Visualization",
    purpose: "Visual data science",
    topModel: "KNIME Analytics Platform",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Supports data processing, machine learning, and analytics through visual node workflows.",
    url: "https://www.knime.com/",
  },
  {
    id: "orange",
    name: "Orange",
    maker: "University of Ljubljana",
    category: "Data Analysis & Visualization",
    purpose: "Open-source data mining",
    topModel: "Orange Visual ML",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Visual data-analysis and machine-learning software widely used for academic experimentation and teaching.",
    url: "https://orangedatamining.com/",
  },
  {
    id: "google-colab",
    name: "Google Colab",
    maker: "Google",
    category: "Data Analysis & Visualization",
    purpose: "Python and AI experimentation",
    topModel: "Colab GPU / TPU Notebooks",
    pricing: "Free & Paid",
    description:
      "Cloud-based Jupyter notebook environment with free GPU/TPU access for Python, ML, and data science.",
    url: "https://colab.research.google.com/",
  },
  {
    id: "kaggle",
    name: "Kaggle",
    maker: "Google",
    category: "Data Analysis & Visualization",
    purpose: "Data science community",
    topModel: "Kaggle Notebooks & Models",
    pricing: "Free & Paid",
    description:
      "Provides public datasets, cloud notebooks, courses, and global machine-learning competitions.",
    url: "https://www.kaggle.com/",
  },
  {
    id: "jupyter",
    name: "Jupyter",
    maker: "Project Jupyter",
    category: "Data Analysis & Visualization",
    purpose: "Open-source notebooks",
    topModel: "JupyterLab",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Interactive computational environment for Python programming, visualization, and reproducible research.",
    url: "https://jupyter.org/",
  },

  // 11. Website & Application Development
  {
    id: "lovable",
    name: "Lovable",
    maker: "Lovable",
    category: "Website & App Development",
    purpose: "Full-stack application generation",
    topModel: "Lovable Full-Stack Builder",
    description:
      "Converts natural-language requirements into full-stack web applications with editable UI and Supabase sync.",
    url: "https://lovable.dev/",
  },
  {
    id: "bolt-new",
    name: "Bolt.new",
    maker: "StackBlitz",
    category: "Website & App Development",
    purpose: "AI web development",
    topModel: "WebContainers Runtime",
    description:
      "Browser-based full-stack environment that generates, installs, and runs web applications from prompts.",
    url: "https://bolt.new/",
  },
  {
    id: "v0",
    name: "v0",
    maker: "Vercel",
    category: "Website & App Development",
    purpose: "Interface and application generation",
    topModel: "v0 Next.js & Tailwind",
    description:
      "Generates modern React, Tailwind, and Next.js interfaces and full-stack app code from prompts.",
    url: "https://v0.dev/",
  },
  {
    id: "replit",
    name: "Replit",
    maker: "Replit",
    category: "Website & App Development",
    purpose: "AI application development",
    topModel: "Replit Agent v2",
    description:
      "Cloud-based workspace supporting AI-assisted app creation, execution, databases, and one-click hosting.",
    url: "https://replit.com/",
  },
  {
    id: "firebase-studio",
    name: "Firebase Studio",
    maker: "Google",
    category: "Website & App Development",
    purpose: "Full-stack development",
    topModel: "Gemini App Prototyping",
    pricing: "Free & Paid",
    description:
      "Cloud development workspace integrating AI-assisted programming with Firebase backend services.",
    url: "https://studio.firebase.google.com/",
  },
  {
    id: "framer",
    name: "Framer",
    maker: "Framer",
    category: "Website & App Development",
    purpose: "Website design",
    topModel: "Framer AI Wireframer",
    description:
      "Combines visual website design and motion publishing with AI-assisted layouts and localization.",
    url: "https://www.framer.com/",
  },
  {
    id: "wix-ai",
    name: "Wix AI",
    maker: "Wix",
    category: "Website & App Development",
    purpose: "Website generation",
    topModel: "Wix AI Site Builder",
    description:
      "Generates customizable websites from conversational requirements and business information.",
    url: "https://www.wix.com/ai-website-builder",
  },
  {
    id: "durable",
    name: "Durable",
    maker: "Durable",
    category: "Website & App Development",
    purpose: "Business website creation",
    topModel: "Durable Instant Site",
    description:
      "Creates business websites and supporting copy in seconds through automated design workflows.",
    url: "https://durable.co/",
  },
  {
    id: "webflow",
    name: "Webflow",
    maker: "Webflow",
    category: "Website & App Development",
    purpose: "Visual web development",
    topModel: "Webflow AI Assistant",
    description:
      "Professional visual web development platform with CMS and AI-assisted design and copy tools.",
    url: "https://webflow.com/",
  },
  {
    id: "flutterflow",
    name: "FlutterFlow",
    maker: "FlutterFlow",
    category: "Website & App Development",
    purpose: "Mobile app development",
    topModel: "FlutterFlow AI Gen",
    description:
      "Visual application builder supporting cross-platform Flutter mobile apps, backends, and AI generation.",
    url: "https://flutterflow.io/",
  },
  {
    id: "bubble",
    name: "Bubble",
    maker: "Bubble",
    category: "Website & App Development",
    purpose: "No-code applications",
    topModel: "Bubble AI App Generator",
    description:
      "Enables building full web applications through visual interface design, databases, and workflows.",
    url: "https://bubble.io/",
  },
  {
    id: "figma-make",
    name: "Figma Make",
    maker: "Figma",
    category: "Website & App Development",
    purpose: "Functional prototyping",
    topModel: "Figma Make Prompt-to-App",
    description:
      "Converts design ideas and natural-language instructions directly into interactive application prototypes.",
    url: "https://www.figma.com/make/",
  },

  // 12. Open-Source & Open-Weight Models
  {
    id: "llama",
    name: "Llama",
    maker: "Meta",
    category: "Open-Source & Open-Weight Models",
    purpose: "General-purpose language models",
    topModel: "Llama 4 Scout & Maverick",
    pricing: "Open Source",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Family of downloadable language models supporting conversation, reasoning, and custom AI applications.",
    url: "https://www.llama.com/",
  },
  {
    id: "qwen",
    name: "Qwen",
    maker: "Alibaba Cloud",
    category: "Open-Source & Open-Weight Models",
    purpose: "Multilingual and multimodal AI",
    topModel: "Qwen3 & Qwen2.5-VL",
    pricing: "Open Source",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Open-weight model family covering language understanding, coding, math reasoning, and vision tasks.",
    url: "https://github.com/QwenLM",
  },
  {
    id: "deepseek-models",
    name: "DeepSeek Models",
    maker: "DeepSeek",
    category: "Open-Source & Open-Weight Models",
    purpose: "Reasoning and programming",
    topModel: "DeepSeek-R1 & DeepSeek-V3",
    pricing: "Open Source",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Downloadable Mixture-of-Experts model families built for language processing, coding, and reasoning.",
    url: "https://github.com/deepseek-ai",
  },
  {
    id: "gemma",
    name: "Gemma",
    maker: "Google DeepMind",
    category: "Open-Source & Open-Weight Models",
    purpose: "Lightweight AI models",
    topModel: "Gemma 3",
    pricing: "Open Source",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Lightweight downloadable open-weight models built from Gemini research for efficient experimentation.",
    url: "https://ai.google.dev/gemma",
  },
  {
    id: "mistral-models",
    name: "Mistral Models",
    maker: "Mistral AI",
    category: "Open-Source & Open-Weight Models",
    purpose: "Language and reasoning models",
    topModel: "Mistral Small 3 & Codestral",
    pricing: "Open Source",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Collection of open-weight models supporting multilingual processing, coding, and efficient deployment.",
    url: "https://huggingface.co/mistralai",
  },
  {
    id: "phi",
    name: "Phi",
    maker: "Microsoft",
    category: "Open-Source & Open-Weight Models",
    purpose: "Small language models",
    topModel: "Phi-4 & Phi-4 Multimodal",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Compact high-efficiency small language model family designed for on-device and edge reasoning.",
    url: "https://huggingface.co/microsoft",
  },
  {
    id: "gpt-oss",
    name: "GPT-OSS",
    maker: "OpenAI",
    category: "Open-Source & Open-Weight Models",
    purpose: "Open-weight reasoning",
    topModel: "gpt-oss-120b & 20b",
    pricing: "Open Source",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "OpenAI's downloadable open-weight reasoning models for experimentation and local deployment.",
    url: "https://github.com/openai/gpt-oss",
  },
  {
    id: "olmo",
    name: "OLMo",
    maker: "Allen Institute for AI",
    category: "Open-Source & Open-Weight Models",
    purpose: "Open language-model research",
    topModel: "OLMo 2",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Fully open research language models releasing training data, code, checkpoints, and weights.",
    url: "https://allenai.org/olmo",
  },
  {
    id: "falcon",
    name: "Falcon",
    maker: "Technology Innovation Institute",
    category: "Open-Source & Open-Weight Models",
    purpose: "Language-model research",
    topModel: "Falcon 3",
    pricing: "Open Source",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Family of open-weight language models developed for NLP research and scalable inference.",
    url: "https://falconllm.tii.ae/",
  },
  {
    id: "granite",
    name: "Granite",
    maker: "IBM",
    category: "Open-Source & Open-Weight Models",
    purpose: "Enterprise AI models",
    topModel: "Granite 3.2",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Apache-licensed enterprise model family supporting language tasks, coding, and guardrails.",
    url: "https://www.ibm.com/granite",
  },
  {
    id: "bloom",
    name: "BLOOM",
    maker: "BigScience",
    category: "Open-Source & Open-Weight Models",
    purpose: "Multilingual language model",
    topModel: "BLOOM 176B",
    pricing: "Open Source",
    licenseType: "Open Weight",
    deployment: "Cloud & Local",
    description:
      "Collaborative international research model supporting 46 natural languages and 13 programming languages.",
    url: "https://huggingface.co/bigscience/bloom",
  },
  {
    id: "bert",
    name: "BERT",
    maker: "Google Research",
    category: "Open-Source & Open-Weight Models",
    purpose: "Language understanding",
    topModel: "BERT Bidirectional Transformer",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Foundational encoder transformer used for classification, NER, embeddings, and NLP research.",
    url: "https://github.com/google-research/bert",
  },
  {
    id: "t5",
    name: "T5",
    maker: "Google Research",
    category: "Open-Source & Open-Weight Models",
    purpose: "Text-to-text processing",
    topModel: "Flan-T5",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Unified text-to-text transformer architecture for translation, summarization, and question answering.",
    url: "https://github.com/google-research/text-to-text-transfer-transformer",
  },
  {
    id: "yolo",
    name: "YOLO",
    maker: "Ultralytics",
    category: "Open-Source & Open-Weight Models",
    purpose: "Computer vision",
    topModel: "YOLO11",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Real-time object detection, segmentation, and pose estimation computer-vision model ecosystem.",
    url: "https://github.com/ultralytics/ultralytics",
  },
  {
    id: "segment-anything",
    name: "Segment Anything",
    maker: "Meta AI",
    category: "Open-Source & Open-Weight Models",
    purpose: "Image segmentation",
    topModel: "SAM 2",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Foundation vision model for promptable object segmentation across images and video streams.",
    url: "https://github.com/facebookresearch/sam2",
  },

  // 13. Open-Source Developer Resources
  {
    id: "hugging-face",
    name: "Hugging Face",
    maker: "Hugging Face",
    category: "Open-Source Developer Resources",
    purpose: "AI model repository",
    topModel: "Hub, Datasets & Spaces",
    pricing: "Free & Paid",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Collaborative AI platform hosting over a million open models, public datasets, and interactive Spaces demos.",
    url: "https://huggingface.co/",
  },
  {
    id: "github",
    name: "GitHub",
    maker: "Microsoft",
    category: "Open-Source Developer Resources",
    purpose: "Open-source development",
    topModel: "GitHub Repositories & Models",
    pricing: "Free & Paid",
    description:
      "Hosts open-source AI frameworks, research implementations, datasets, and collaborative software repos.",
    url: "https://github.com/",
  },
  {
    id: "modelscope",
    name: "ModelScope",
    maker: "Alibaba",
    category: "Open-Source Developer Resources",
    purpose: "AI model repository",
    topModel: "ModelScope Hub",
    pricing: "Open Source",
    licenseType: "Open Source",
    description:
      "Provides downloadable AI models, datasets, and developer resources across language, vision, and audio.",
    url: "https://modelscope.cn/",
  },
  {
    id: "pytorch",
    name: "PyTorch",
    maker: "PyTorch Foundation",
    category: "Open-Source Developer Resources",
    purpose: "Deep-learning framework",
    topModel: "PyTorch 2.x & torch.compile",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Open-source deep-learning framework widely used for neural-network research, training, and deployment.",
    url: "https://pytorch.org/",
  },
  {
    id: "tensorflow",
    name: "TensorFlow",
    maker: "Google / Community",
    category: "Open-Source Developer Resources",
    purpose: "Machine-learning framework",
    topModel: "TensorFlow & TFLite",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "End-to-end open-source ecosystem for training and deploying machine-learning models across cloud and edge.",
    url: "https://www.tensorflow.org/",
  },
  {
    id: "keras",
    name: "Keras",
    maker: "Keras Community",
    category: "Open-Source Developer Resources",
    purpose: "Deep learning",
    topModel: "Keras 3 (JAX / PyTorch / TF)",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Multi-backend high-level neural-network API designed for fast, clean deep-learning experimentation.",
    url: "https://keras.io/",
  },
  {
    id: "scikit-learn",
    name: "Scikit-learn",
    maker: "Open-source Community",
    category: "Open-Source Developer Resources",
    purpose: "Machine learning",
    topModel: "Scikit-learn Classical ML",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Essential Python library for classification, regression, clustering, preprocessing, and model evaluation.",
    url: "https://scikit-learn.org/",
  },
  {
    id: "opencv",
    name: "OpenCV",
    maker: "OpenCV Community",
    category: "Open-Source Developer Resources",
    purpose: "Computer vision",
    topModel: "OpenCV 4.x",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Open-source computer-vision library for real-time image processing, video analysis, and camera calibration.",
    url: "https://opencv.org/",
  },
  {
    id: "transformers",
    name: "Transformers",
    maker: "Hugging Face",
    category: "Open-Source Developer Resources",
    purpose: "Model development",
    topModel: "HF Transformers Library",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Standardized Python library providing unified access to thousands of pretrained language, vision, and audio models.",
    url: "https://github.com/huggingface/transformers",
  },
  {
    id: "diffusers",
    name: "Diffusers",
    maker: "Hugging Face",
    category: "Open-Source Developer Resources",
    purpose: "Generative AI development",
    topModel: "HF Diffusers Pipelines",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Modular library for training and running diffusion-based image, video, and audio generation models.",
    url: "https://github.com/huggingface/diffusers",
  },
  {
    id: "gradio",
    name: "Gradio",
    maker: "Hugging Face",
    category: "Open-Source Developer Resources",
    purpose: "AI demonstrations",
    topModel: "Gradio Web UI SDK",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Python framework for spinning up interactive web interfaces and shareable demos for ML models.",
    url: "https://www.gradio.app/",
  },
  {
    id: "streamlit",
    name: "Streamlit",
    maker: "Snowflake",
    category: "Open-Source Developer Resources",
    purpose: "AI and data applications",
    topModel: "Streamlit App Framework",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Open-source Python framework for turning data scripts into interactive dashboards and AI web apps.",
    url: "https://streamlit.io/",
  },
  {
    id: "unsloth",
    name: "Unsloth",
    maker: "Unsloth AI",
    category: "Open-Source Developer Resources",
    purpose: "Model fine-tuning",
    topModel: "Unsloth Fast LoRA",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Accelerates LLM fine-tuning and reduces VRAM usage for Llama, Qwen, Gemma, and DeepSeek.",
    url: "https://unsloth.ai/",
  },
  {
    id: "chroma",
    name: "Chroma",
    maker: "Chroma",
    category: "Open-Source Developer Resources",
    purpose: "Vector database",
    topModel: "ChromaDB",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Open-source embedding database built for storing vectors and powering semantic retrieval in AI apps.",
    url: "https://www.trychroma.com/",
  },
  {
    id: "qdrant",
    name: "Qdrant",
    maker: "Qdrant",
    category: "Open-Source Developer Resources",
    purpose: "Vector search",
    topModel: "Qdrant Vector Engine",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "High-performance open-source vector similarity search engine for RAG and semantic recommendations.",
    url: "https://qdrant.tech/",
  },
  {
    id: "milvus",
    name: "Milvus",
    maker: "Zilliz / Community",
    category: "Open-Source Developer Resources",
    purpose: "Vector database",
    topModel: "Milvus Distributed Vector DB",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Cloud & Local",
    description:
      "Open-source vector database engineered for billion-scale similarity search and AI retrieval.",
    url: "https://milvus.io/",
  },
  {
    id: "ragflow",
    name: "RAGFlow",
    maker: "Infiniflow",
    category: "Open-Source Developer Resources",
    purpose: "Retrieval-augmented generation",
    topModel: "RAGFlow Deep Doc Engine",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Open-source RAG engine combining deep document understanding with grounded LLM citations.",
    url: "https://github.com/infiniflow/ragflow",
  },

  // 14. Local AI & Model Hosting
  {
    id: "ollama",
    name: "Ollama",
    maker: "Ollama",
    category: "Local AI & Model Hosting",
    purpose: "Local model execution",
    topModel: "Ollama Local Runner",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Makes downloading and running open-weight LLMs and vision models locally effortless via CLI and API.",
    url: "https://ollama.com/",
  },
  {
    id: "lm-studio",
    name: "LM Studio",
    maker: "LM Studio",
    category: "Local AI & Model Hosting",
    purpose: "Local AI desktop application",
    topModel: "GGUF & MLX Desktop",
    pricing: "Free & Paid",
    deployment: "Local",
    description:
      "Graphical desktop app for discovering, downloading, and chatting with local GGUF and MLX models.",
    url: "https://lmstudio.ai/",
  },
  {
    id: "jan",
    name: "Jan",
    maker: "Jan / Community",
    category: "Local AI & Model Hosting",
    purpose: "Open-source desktop AI",
    topModel: "Jan Local Assistant",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "100% offline open-source desktop AI assistant with local model management and OpenAI-compatible server.",
    url: "https://jan.ai/",
  },
  {
    id: "open-webui",
    name: "Open WebUI",
    maker: "Open WebUI Community",
    category: "Local AI & Model Hosting",
    purpose: "Self-hosted AI interface",
    topModel: "Self-Hosted Chat UI",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Feature-rich self-hosted browser interface for Ollama, OpenAI-compatible endpoints, and local RAG.",
    url: "https://openwebui.com/",
  },
  {
    id: "gpt4all",
    name: "GPT4All",
    maker: "Nomic AI",
    category: "Local AI & Model Hosting",
    purpose: "Local language models",
    topModel: "Nomic LocalDocs",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Privacy-first desktop environment for running local LLMs and querying local document folders.",
    url: "https://www.nomic.ai/gpt4all",
  },
  {
    id: "anythingllm",
    name: "AnythingLLM",
    maker: "Mintplex Labs",
    category: "Local AI & Model Hosting",
    purpose: "Document-based local AI",
    topModel: "All-in-One Local RAG",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Full-stack desktop and Docker workspace turning documents into private, citation-backed AI chats.",
    url: "https://anythingllm.com/",
  },
  {
    id: "llama-cpp",
    name: "llama.cpp",
    maker: "ggml Community",
    category: "Local AI & Model Hosting",
    purpose: "Efficient model inference",
    topModel: "GGUF CPU/GPU Engine",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "High-speed C/C++ inference engine running quantized LLMs across CPUs, Apple Silicon, and GPUs.",
    url: "https://github.com/ggml-org/llama.cpp",
  },
  {
    id: "vllm",
    name: "vLLM",
    maker: "vLLM Community",
    category: "Local AI & Model Hosting",
    purpose: "High-performance model serving",
    topModel: "PagedAttention Server",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Production-grade high-throughput LLM serving engine powered by PagedAttention and continuous batching.",
    url: "https://github.com/vllm-project/vllm",
  },
  {
    id: "localai",
    name: "LocalAI",
    maker: "LocalAI Community",
    category: "Local AI & Model Hosting",
    purpose: "Self-hosted AI APIs",
    topModel: "Drop-in Local OpenAI API",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Self-hosted drop-in replacement API for running LLMs, image generation, and audio locally on consumer hardware.",
    url: "https://localai.io/",
  },
  {
    id: "librechat",
    name: "LibreChat",
    maker: "LibreChat Community",
    category: "Local AI & Model Hosting",
    purpose: "Multi-model AI interface",
    topModel: "Self-Hosted Multi-Provider",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Open-source self-hosted chat portal unifying local models and cloud AI APIs for teams.",
    url: "https://www.librechat.ai/",
  },
  {
    id: "sglang",
    name: "SGLang",
    maker: "SGLang Community",
    category: "Local AI & Model Hosting",
    purpose: "Model inference",
    topModel: "RadixAttention Serving",
    pricing: "Open Source",
    licenseType: "Open Source",
    deployment: "Local",
    description:
      "Fast serving framework for LLMs and vision-language models featuring RadixAttention prefix caching.",
    url: "https://github.com/sgl-project/sglang",
  },

  // 15. AI APIs & Cloud Platforms
  {
    id: "openai-platform",
    name: "OpenAI Platform",
    maker: "OpenAI",
    category: "AI APIs & Cloud Platforms",
    purpose: "AI API development",
    topModel: "Responses, Realtime & GPT-5 APIs",
    pricing: "Paid",
    description:
      "Developer APIs for integrating reasoning, vision, audio, embeddings, and tool-using agents into apps.",
    url: "https://platform.openai.com/",
  },
  {
    id: "anthropic-console",
    name: "Anthropic Console",
    maker: "Anthropic",
    category: "AI APIs & Cloud Platforms",
    purpose: "Claude API development",
    topModel: "Claude API & Prompt Workbench",
    pricing: "Paid",
    description:
      "Developer workbench for testing prompts, evaluating outputs, and integrating Claude models via API.",
    url: "https://console.anthropic.com/",
  },
  {
    id: "google-ai-studio",
    name: "Google AI Studio",
    maker: "Google",
    category: "AI APIs & Cloud Platforms",
    purpose: "Gemini API development",
    topModel: "Gemini 2.5 API",
    pricing: "Free & Paid",
    description:
      "Interactive prototyping environment for testing Gemini models and exporting production API code.",
    url: "https://aistudio.google.com/",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    maker: "OpenRouter",
    category: "AI APIs & Cloud Platforms",
    purpose: "Multi-model API",
    topModel: "Unified 300+ Model Gateway",
    description:
      "Single standardized API routing across OpenAI, Anthropic, Google, DeepSeek, Meta, and Mistral models.",
    url: "https://openrouter.ai/",
  },
  {
    id: "groqcloud",
    name: "GroqCloud",
    maker: "Groq",
    category: "AI APIs & Cloud Platforms",
    purpose: "AI inference",
    topModel: "LPU Ultra-Fast Inference",
    description:
      "Cloud inference platform delivering hundreds of tokens per second on open-weight models via LPU hardware.",
    url: "https://console.groq.com/",
  },
  {
    id: "together-ai",
    name: "Together AI",
    maker: "Together AI",
    category: "AI APIs & Cloud Platforms",
    purpose: "AI model hosting",
    topModel: "Together Inference & Fine-Tuning",
    pricing: "Paid",
    description:
      "Cloud infrastructure for running, fine-tuning, and scaling open-weight generative models.",
    url: "https://www.together.ai/",
  },
  {
    id: "fireworks-ai",
    name: "Fireworks AI",
    maker: "Fireworks AI",
    category: "AI APIs & Cloud Platforms",
    purpose: "Model inference",
    topModel: "FireAttention Engine",
    pricing: "Paid",
    description:
      "Low-latency developer platform for deploying and serving customized language and multimodal models.",
    url: "https://fireworks.ai/",
  },
  {
    id: "replicate",
    name: "Replicate",
    maker: "Replicate",
    category: "AI APIs & Cloud Platforms",
    purpose: "Cloud model execution",
    topModel: "Cog Container Cloud",
    pricing: "Paid",
    description:
      "Lets developers run thousands of community and commercial image, video, and LLM models via simple APIs.",
    url: "https://replicate.com/",
  },
  {
    id: "fal-ai",
    name: "fal.ai",
    maker: "fal",
    category: "AI APIs & Cloud Platforms",
    purpose: "Generative media APIs",
    topModel: "Flux, Veo & Kling Media APIs",
    pricing: "Paid",
    description:
      "High-speed developer infrastructure specialized in running real-time image, video, and audio models.",
    url: "https://fal.ai/",
  },
  {
    id: "amazon-bedrock",
    name: "Amazon Bedrock",
    maker: "Amazon Web Services",
    category: "AI APIs & Cloud Platforms",
    purpose: "Enterprise AI development",
    topModel: "AWS Managed Foundation Models",
    pricing: "Paid",
    description:
      "Managed AWS service providing unified API access to Claude, Llama, Nova, and enterprise guardrails.",
    url: "https://aws.amazon.com/bedrock/",
  },
  {
    id: "google-vertex-ai",
    name: "Google Vertex AI",
    maker: "Google Cloud",
    category: "AI APIs & Cloud Platforms",
    purpose: "Machine-learning infrastructure",
    topModel: "Vertex Model Garden",
    pricing: "Paid",
    description:
      "Enterprise Google Cloud platform for training, tuning, evaluating, and deploying ML and Gemini apps.",
    url: "https://cloud.google.com/vertex-ai",
  },
  {
    id: "microsoft-foundry",
    name: "Microsoft Foundry",
    maker: "Microsoft",
    category: "AI APIs & Cloud Platforms",
    purpose: "Enterprise AI applications",
    topModel: "Azure AI Foundry",
    pricing: "Paid",
    description:
      "Cloud development environment for building, evaluating, and governing enterprise AI applications on Azure.",
    url: "https://ai.azure.com/",
  },
  {
    id: "cloudflare-workers-ai",
    name: "Cloudflare Workers AI",
    maker: "Cloudflare",
    category: "AI APIs & Cloud Platforms",
    purpose: "Serverless AI inference",
    topModel: "Edge GPU Inference",
    description:
      "Runs serverless AI model inference across Cloudflare's global edge network directly from Workers.",
    url: "https://developers.cloudflare.com/workers-ai/",
  },

  // 16. Education & Learning
  {
    id: "khanmigo",
    name: "Khanmigo",
    maker: "Khan Academy",
    category: "Education & Learning",
    purpose: "AI tutoring",
    topModel: "Khan Academy Socratic Tutor",
    description:
      "Guides students step-by-step with Socratic hints rather than giving away answers directly.",
    url: "https://www.khanacademy.org/khan-labs",
  },
  {
    id: "quizlet",
    name: "Quizlet",
    maker: "Quizlet",
    category: "Education & Learning",
    purpose: "Exam preparation",
    topModel: "Q-Chat & Magic Notes",
    description:
      "Provides flashcards, adaptive practice tests, and AI-assisted study guides from class notes.",
    url: "https://quizlet.com/",
  },
  {
    id: "photomath",
    name: "Photomath",
    maker: "Google",
    category: "Education & Learning",
    purpose: "Mathematics learning",
    topModel: "Photomath Visual Solver",
    description:
      "Scans handwritten or printed math equations and walks through clear step-by-step explanations.",
    url: "https://photomath.com/",
  },
  {
    id: "symbolab",
    name: "Symbolab",
    maker: "Symbolab / Learneo",
    category: "Education & Learning",
    purpose: "Mathematical problem-solving",
    topModel: "Symbolic Calculus Engine",
    description:
      "Supports symbolic algebra, calculus, linear algebra, and step-by-step mathematical proofs.",
    url: "https://www.symbolab.com/",
  },
  {
    id: "mathway",
    name: "Mathway",
    maker: "Chegg",
    category: "Education & Learning",
    purpose: "Mathematics assistance",
    topModel: "Mathway Computational Solver",
    description:
      "Provides computational support across algebra, trigonometry, calculus, and statistics.",
    url: "https://www.mathway.com/",
  },
  {
    id: "socratic",
    name: "Socratic",
    maker: "Google",
    category: "Education & Learning",
    purpose: "Academic explanations",
    topModel: "Google Learning AI",
    pricing: "Free & Paid",
    description:
      "Educational companion helping students grasp science, math, and humanities concepts visually.",
    url: "https://socratic.org/",
  },
  {
    id: "magicschool",
    name: "MagicSchool",
    maker: "MagicSchool AI",
    category: "Education & Learning",
    purpose: "Educational productivity",
    topModel: "MagicSchool Educator Suite",
    description:
      "Supports teachers and faculty with rubric creation, lesson planning, and differentiated learning materials.",
    url: "https://www.magicschool.ai/",
  },
  {
    id: "brisk-teaching",
    name: "Brisk Teaching",
    maker: "Brisk Teaching",
    category: "Education & Learning",
    purpose: "Teaching assistance",
    topModel: "Brisk Chrome Copilot",
    description:
      "Helps educators create quizzes, provide constructive feedback, and adapt reading levels.",
    url: "https://www.briskteaching.com/",
  },
  {
    id: "diffit",
    name: "Diffit",
    maker: "Diffit",
    category: "Education & Learning",
    purpose: "Learning resources",
    topModel: "Diffit Curriculum Adapter",
    description:
      "Adapts articles and topics into leveled reading passages, vocabulary lists, and comprehension questions.",
    url: "https://web.diffit.me/",
  },
  {
    id: "explainpaper",
    name: "Explainpaper",
    maker: "Explainpaper",
    category: "Education & Learning",
    purpose: "Academic comprehension",
    topModel: "Paper Highlight Explainer",
    description:
      "Lets students highlight confusing passages in research PDFs for plain-language explanations.",
    url: "https://www.explainpaper.com/",
  },

  // 17. AI News & Benchmarks
  {
    id: "artificial-analysis",
    name: "Artificial Analysis",
    maker: "Artificial Analysis",
    category: "AI News & Benchmarks",
    purpose: "Model comparison",
    topModel: "Speed, Quality & Cost Index",
    pricing: "Free & Paid",
    description:
      "Independent benchmarks comparing AI models across intelligence, tokens-per-second, latency, and API pricing.",
    url: "https://artificialanalysis.ai/",
  },
  {
    id: "lmarena",
    name: "LMArena",
    maker: "LMArena",
    category: "AI News & Benchmarks",
    purpose: "Model benchmarking",
    topModel: "Blind Elo Leaderboard",
    pricing: "Open Source",
    licenseType: "Open Source",
    description:
      "Crowdsourced blind head-to-head evaluation platform ranking frontier LLMs, coding, and vision models.",
    url: "https://lmarena.ai/",
  },
  {
    id: "livebench",
    name: "LiveBench",
    maker: "LiveBench Research Community",
    category: "AI News & Benchmarks",
    purpose: "AI benchmarking",
    topModel: "Contamination-Free Eval",
    pricing: "Open Source",
    licenseType: "Open Source",
    description:
      "Evaluates language models monthly using fresh, contamination-free math, coding, and reasoning tasks.",
    url: "https://livebench.ai/",
  },
  {
    id: "arxiv",
    name: "arXiv",
    maker: "Cornell University",
    category: "AI News & Benchmarks",
    purpose: "Research publications",
    topModel: "cs.AI / cs.LG / cs.CL Preprints",
    pricing: "Open Source",
    licenseType: "Open Source",
    description:
      "Open-access preprint repository for artificial intelligence, machine learning, and computer-science papers.",
    url: "https://arxiv.org/",
  },
  {
    id: "papers-with-code",
    name: "Papers with Code",
    maker: "Meta AI",
    category: "AI News & Benchmarks",
    purpose: "Research implementations",
    topModel: "SOTA Benchmarks & Code",
    pricing: "Open Source",
    licenseType: "Open Source",
    description:
      "Connects machine-learning research papers directly with open-source code repositories and SOTA leaderboards.",
    url: "https://paperswithcode.com/",
  },
  {
    id: "the-batch",
    name: "The Batch",
    maker: "DeepLearning.AI",
    category: "AI News & Benchmarks",
    purpose: "AI news",
    topModel: "Weekly AI Research Brief",
    pricing: "Free & Paid",
    description:
      "Weekly educational newsletter by Andrew Ng and DeepLearning.AI covering research breakthroughs and industry news.",
    url: "https://www.deeplearning.ai/the-batch/",
  },
  {
    id: "hugging-face-papers",
    name: "Hugging Face Papers",
    maker: "Hugging Face",
    category: "AI News & Benchmarks",
    purpose: "Research discovery",
    topModel: "Daily Papers Feed",
    pricing: "Open Source",
    licenseType: "Open Source",
    description:
      "Community-curated daily feed for discovering, upvoting, and discussing the latest AI research papers.",
    url: "https://huggingface.co/papers",
  },
];

export const AI_TOOLS: AiToolItem[] = RAW_TOOLS.map(createTool);

const FEATURED_IDS = [
  "chatgpt",
  "claude",
  "nano-banana",
  "google-veo",
  "elevenlabs",
  "perplexity",
  "notebooklm",
  "n8n",
] as const;

export const FEATURED_RECOMMENDED_TOOLS: AiToolItem[] = FEATURED_IDS.map((id) =>
  AI_TOOLS.find((t) => t.id === id)
).filter((t): t is AiToolItem => Boolean(t));

const SEARCH_STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "best",
  "for",
  "in",
  "of",
  "on",
  "the",
  "to",
  "tool",
  "tools",
  "used",
  "with",
]);

export interface AiToolsFilterOptions {
  query?: string;
  category?: AiToolCategory | "All";
  pricing?: AiPricingType | "All";
  licenseType?: AiLicenseType | "All";
  deployment?: AiDeploymentType | "All";
  sort?: "featured" | "az";
}

export function searchAiTools(
  tools: AiToolItem[],
  options: AiToolsFilterOptions
): AiToolItem[] {
  const {
    query = "",
    category = "All",
    pricing = "All",
    licenseType = "All",
    deployment = "All",
    sort = "featured",
  } = options;

  let list = tools.filter((tool) => {
    if (category !== "All" && tool.category !== category) return false;
    if (pricing !== "All" && tool.pricing !== pricing) return false;
    if (licenseType !== "All" && tool.licenseType !== licenseType) return false;
    if (deployment !== "All" && tool.deployment !== deployment) return false;
    return true;
  });

  const normalized = query.trim().toLowerCase();
  if (normalized) {
    const rawTokens = normalized
      .replace(/[^a-z0-9\s.+/-]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    const meaningfulTokens = rawTokens.filter((t) => !SEARCH_STOP_WORDS.has(t));
    const tokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;

    list = list.filter((tool) => {
      const haystack = [
        tool.name,
        tool.maker,
        tool.category,
        tool.purpose,
        tool.topModel,
        tool.description,
        tool.pricing,
        tool.licenseType,
        tool.deployment,
        ...tool.highlights,
        ...tool.useCases,
        ...tool.keywords,
      ]
        .join(" ")
        .toLowerCase();

      if (haystack.includes(normalized)) return true;
      return tokens.every((token) => haystack.includes(token));
    });
  }

  if (sort === "az") {
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }

  return [...list].sort((a, b) => Number(b.recommended) - Number(a.recommended));
}

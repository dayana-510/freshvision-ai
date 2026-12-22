# FreshVision AI

**Intelligent Food Freshness Detection and Quality Inspection System**

FreshVision AI is a full-stack computer vision web application that identifies fruit and vegetable types, classifies their freshness as **Fresh** or **Rotten**, calculates confidence scores, provides **Grad-CAM** visual attention heatmaps, and generates downloadable **PDF** and **CSV** inspection reports. It also includes interactive labs covering a 20-class produce dataset, image preprocessing and augmentation, EfficientNet-B0 transfer learning, evaluation metrics, and end-to-end validation.

## Live Application

- **Working Frontend URL:** https://ais-pre-pj37fx6iaf43ole3hkasxd-1052025025385.asia-east1.run.app

## Features

- **Live Produce Inspector**
  - Upload JPEG, PNG, or WebP images via drag-and-drop or file picker, capture directly from your camera, or inspect 5 bundled studio produce specimens.
  - Classifies produce type and freshness (`Fresh` vs. `Rotten`), assigns commercial quality grades (`Grade A`, `Grade B`, `Reject`), estimates shelf life, and lists visual defect observations and storage guidance.
  - Built-in non-produce input rejection and strict MIME/size validation (up to 10 MB).
- **Interactive Grad-CAM Heatmap Viewer**
  - Toggle between **Overlay**, **Original**, **Heatmap**, and **Side-by-Side** modes.
  - Switch between scientific color ramps (**Jet**, **Viridis**, **Inferno**) and adjust heatmap opacity.
  - Hover over the image to inspect normalized `(x, y)` coordinates, activation intensity (`α`), and feature labels.
- **Downloadable PDF & CSV Reports**
  - Single-specimen PDF reports embedding both the original image and the Grad-CAM heatmap overlay, class probability bars, observations, and recommendations.
  - Batch landscape PDF and RFC-4180 escaped CSV exports across your saved inspection history.
- **Architecture & Preprocessing Lab (Objectives 1 & 2)**
  - Interactive EfficientNet-B0 transfer learning explorer showing parameter budgets and layer freezing across Stage 1 and Stage 2.
  - Real-time canvas preprocessing and augmentation simulator (`224×224`, `256×256`, `300×300`, normalization scaling, rotation, brightness, contrast, horizontal flip) with live RGB tensor summary stats.
  - Filterable 20-class produce dataset taxonomy table (`10` produce types × `Fresh` / `Rotten`).
- **Training & Evaluation Lab (Objective 3)**
  - Two-stage training reference curves (accuracy and categorical cross-entropy loss) with interactive epoch crosshair inspection.
  - Interactive 10×10 produce-family confusion matrix heatmap and macro evaluation metrics.
  - Copy-ready TensorFlow/Keras Python reference scripts (`data_pipeline.py`, `train_efficientnet.py`, `gradcam.py`).
- **Inspection Ledger & Validation Suite (Objectives 4 & 5)**
  - Searchable and filterable inspection history persisted in browser `localStorage`.
  - Automated end-to-end validation runner checking server health, MIME/payload rejection, non-produce detection, Grad-CAM canvas synthesis, and CSV serialization.

## Project Structure

```text
├── server.ts                         # Express server, Vite middleware, and /api/inspect endpoint
├── index.html                        # HTML entry point and metadata
├── metadata.json                     # App metadata and capabilities
├── package.json                      # Dependencies and npm scripts
└── src/
    ├── App.tsx                       # Root application shell, state, and persistence
    ├── index.css                     # Tailwind CSS v4 config and typography tokens
    ├── types/inspection.ts           # Shared TypeScript interfaces
    ├── data/curriculum.ts            # 20-class dataset, samples, training curves, Python scripts
    ├── utils/
    │   ├── gradcam.ts                # Canvas Grad-CAM heatmap generator & colormaps
    │   └── reports.ts                # PDF (jsPDF) and CSV report exporters
    └── components/
        ├── TopNav.tsx                # Navigation bar
        ├── GradCamViewport.tsx       # Interactive Grad-CAM canvas viewer
        ├── InspectorView.tsx         # Live inspection workbench
        ├── ArchitectureView.tsx      # Architecture & preprocessing simulator
        ├── TrainingView.tsx          # Training curves, confusion matrix & Python code
        └── ReportsView.tsx           # Saved ledger, batch exports & validation suite
```

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, HTML5 Canvas, jsPDF
- **Backend:** Node.js, Express, `@google/genai` (server-side multimodal vision inspection)
- **Curriculum Reference:** TensorFlow / Keras EfficientNet-B0 two-stage transfer learning pipeline

## Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and set your key:
   ```bash
   cp .env.example .env
   ```
   Required variables:
   - `GEMINI_API_KEY` — API key used exclusively on the server in `server.ts`.
   - `APP_URL` — Hosted application URL.

3. **Start the development server**
   ```bash
   npm run dev
   ```
   The full-stack server listens on `http://localhost:3000`.

4. **Type-check and build for production**
   ```bash
   npm run lint
   npm run build
   npm start
   ```

## Notes on Reference Metrics vs. Live Inference

- **Live inspections** in the **Inspector** tab perform real multimodal image analysis through `POST /api/inspect` and synthesize Grad-CAM overlays anchored to the model's reported spatial attention regions.
- **Curriculum metrics** in the **Architecture** and **Training** tabs represent reference EfficientNet-B0 benchmark data illustrating the two-stage training methodology, confusion matrix analysis, and Keras implementation.

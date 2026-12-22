export type NavTab = 'inspector' | 'architecture' | 'training' | 'reports';

export type FreshnessLabel = 'Fresh' | 'Rotten';
export type QualityGrade = 'Grade A' | 'Grade B' | 'Reject';
export type ColormapName = 'jet' | 'viridis' | 'inferno';
export type ViewportMode = 'overlay' | 'original' | 'heatmap' | 'split';

export interface GradCamRegion {
  /** Normalized horizontal center (0..1) */
  x: number;
  /** Normalized vertical center (0..1) */
  y: number;
  /** Normalized horizontal radius (0.04..0.5) */
  rx: number;
  /** Normalized vertical radius (0.04..0.5) */
  ry: number;
  /** Relative activation intensity (0..1) */
  weight: number;
  /** Short clinical feature label explaining this attention region */
  label: string;
}

export interface ClassProbability {
  className: string;
  probability: number;
}

export interface VisualDefect {
  category: string;
  severity: 'None' | 'Low' | 'Moderate' | 'High';
  observation: string;
}

export interface InspectionResult {
  isProduce: boolean;
  rejectionReason?: string;
  produceType: string;
  predictedClass: string;
  freshness: FreshnessLabel;
  confidence: number;
  qualityGrade: QualityGrade;
  shelfLifeEstimate: string;
  storageRecommendation: string;
  explanation: string;
  visualDefects: VisualDefect[];
  classProbabilities: ClassProbability[];
  gradCamRegions: GradCamRegion[];
  inferenceTimeMs: number;
}

export interface InspectionRecord extends InspectionResult {
  id: string;
  batchCode: string;
  fileName: string;
  imageWidth: number;
  imageHeight: number;
  imageDataUrl: string;
  sourceKind: 'upload' | 'sample' | 'camera';
  inspectedAt: string;
  colormapUsed: ColormapName;
}

export interface ProduceSample {
  id: string;
  label: string;
  produceType: string;
  expectedFreshness: FreshnessLabel;
  src: string;
  notes: string;
}

export interface DatasetClassEntry {
  id: string;
  index: number;
  produceType: string;
  category: 'Fruit' | 'Vegetable';
  freshness: FreshnessLabel;
  label: string;
  trainCount: number;
  valCount: number;
  testCount: number;
  precision: number;
  recall: number;
  f1: number;
  keyIndicators: string;
}

export interface ArchitectureStage {
  id: string;
  name: string;
  stageGroup: 'Backbone' | 'Head';
  outputShape: string;
  totalParams: number;
  stage1Trainable: boolean;
  stage2Trainable: boolean;
  operation: string;
  purpose: string;
}

export interface TrainingEpoch {
  epoch: number;
  stage: 1 | 2;
  trainAcc: number;
  valAcc: number;
  trainLoss: number;
  valLoss: number;
  learningRate: number;
}

export interface PreprocessingParams {
  targetSize: 224 | 256 | 300;
  normalization: 'efficientnet' | 'zero_one' | 'minus_one_one';
  rotationDeg: number;
  brightness: number;
  contrast: number;
  flipHorizontal: boolean;
}

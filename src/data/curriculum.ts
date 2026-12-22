import type {
  ArchitectureStage,
  DatasetClassEntry,
  ProduceSample,
  TrainingEpoch,
} from '../types/inspection';

export const PRODUCE_SAMPLES: ProduceSample[] = [
  {
    id: 'sample-fresh-apple',
    label: 'Fresh Apple',
    produceType: 'Apple',
    expectedFreshness: 'Fresh',
    src: '/src/assets/images/sample_fresh_apple_1797939109775.jpg',
    notes: 'Crisp Honeycrisp specimen with intact striated peel and healthy stem.',
  },
  {
    id: 'sample-rotten-apple',
    label: 'Rotten Apple',
    produceType: 'Apple',
    expectedFreshness: 'Rotten',
    src: '/src/assets/images/sample_rotten_apple_1797939107951.jpg',
    notes: 'Visible sunken brown rot lesion and fungal mold growth near the stem.',
  },
  {
    id: 'sample-fresh-banana',
    label: 'Fresh Banana',
    produceType: 'Banana',
    expectedFreshness: 'Fresh',
    src: '/src/assets/images/sample_fresh_banana_1797939108601.jpg',
    notes: 'Evenly ripened bright yellow peel with clean green-tipped stem.',
  },
  {
    id: 'sample-rotten-banana',
    label: 'Rotten Banana',
    produceType: 'Banana',
    expectedFreshness: 'Rotten',
    src: '/src/assets/images/sample_rotten_banana_1797939110406.jpg',
    notes: 'Extensive mottled black decay patches and shriveled stem necrosis.',
  },
  {
    id: 'sample-rotten-tomato',
    label: 'Rotten Tomato',
    produceType: 'Tomato',
    expectedFreshness: 'Rotten',
    src: '/src/assets/images/sample_rotten_tomato_1797939110615.jpg',
    notes: 'Cracked epidermis with soft breakdown and white-green fungal colony.',
  },
];

export const PRODUCE_FAMILIES = [
  'Apple',
  'Banana',
  'Orange',
  'Tomato',
  'Potato',
  'Bell Pepper',
  'Cucumber',
  'Carrot',
  'Strawberry',
  'Grape',
] as const;

/**
 * 20-class produce freshness benchmark dataset taxonomy
 * (10 produce types × Fresh / Rotten) used in Objectives 1–3.
 */
export const DATASET_CLASSES: DatasetClassEntry[] = [
  { id: 'fresh_apple', index: 0, produceType: 'Apple', category: 'Fruit', freshness: 'Fresh', label: 'Fresh Apple', trainCount: 540, valCount: 115, testCount: 115, precision: 98.3, recall: 97.4, f1: 97.8, keyIndicators: 'Uniform sheen, firm contour, crisp stem.' },
  { id: 'rotten_apple', index: 1, produceType: 'Apple', category: 'Fruit', freshness: 'Rotten', label: 'Rotten Apple', trainCount: 520, valCount: 110, testCount: 110, precision: 97.3, recall: 98.2, f1: 97.7, keyIndicators: 'Sunken brown lesions, wrinkled skin, stem mold.' },
  { id: 'fresh_banana', index: 2, produceType: 'Banana', category: 'Fruit', freshness: 'Fresh', label: 'Fresh Banana', trainCount: 560, valCount: 120, testCount: 120, precision: 99.2, recall: 98.3, f1: 98.7, keyIndicators: 'Bright yellow peel, intact green crown.' },
  { id: 'rotten_banana', index: 3, produceType: 'Banana', category: 'Fruit', freshness: 'Rotten', label: 'Rotten Banana', trainCount: 530, valCount: 115, testCount: 115, precision: 98.3, recall: 99.1, f1: 98.7, keyIndicators: 'Confluent dark bruising, black stem tip.' },
  { id: 'fresh_orange', index: 4, produceType: 'Orange', category: 'Fruit', freshness: 'Fresh', label: 'Fresh Orange', trainCount: 490, valCount: 105, testCount: 105, precision: 97.1, recall: 96.2, f1: 96.6, keyIndicators: 'Vibrant citrus oil pores, tight calyx.' },
  { id: 'rotten_orange', index: 5, produceType: 'Orange', category: 'Fruit', freshness: 'Rotten', label: 'Rotten Orange', trainCount: 480, valCount: 100, testCount: 100, precision: 96.1, recall: 97.0, f1: 96.5, keyIndicators: 'Blue-green penicillium mold, soft indentations.' },
  { id: 'fresh_tomato', index: 6, produceType: 'Tomato', category: 'Vegetable', freshness: 'Fresh', label: 'Fresh Tomato', trainCount: 510, valCount: 110, testCount: 110, precision: 96.4, recall: 97.3, f1: 96.8, keyIndicators: 'Taut glossy epidermis, green calyx intact.' },
  { id: 'rotten_tomato', index: 7, produceType: 'Tomato', category: 'Vegetable', freshness: 'Rotten', label: 'Rotten Tomato', trainCount: 500, valCount: 105, testCount: 105, precision: 97.1, recall: 96.2, f1: 96.6, keyIndicators: 'Radial skin splits, weeping decay, white mold.' },
  { id: 'fresh_potato', index: 8, produceType: 'Potato', category: 'Vegetable', freshness: 'Fresh', label: 'Fresh Potato', trainCount: 460, valCount: 98, testCount: 98, precision: 95.8, recall: 94.9, f1: 95.3, keyIndicators: 'Dry uniform periderm, shallow tight eyes.' },
  { id: 'rotten_potato', index: 9, produceType: 'Potato', category: 'Vegetable', freshness: 'Rotten', label: 'Rotten Potato', trainCount: 455, valCount: 96, testCount: 96, precision: 94.8, recall: 95.8, f1: 95.3, keyIndicators: 'Green solanine patches, soft rot cavities, sprouting.' },
  { id: 'fresh_bell_pepper', index: 10, produceType: 'Bell Pepper', category: 'Vegetable', freshness: 'Fresh', label: 'Fresh Bell Pepper', trainCount: 470, valCount: 100, testCount: 100, precision: 96.9, recall: 96.0, f1: 96.4, keyIndicators: 'Waxy firm lobes, crisp green pedicel.' },
  { id: 'rotten_bell_pepper', index: 11, produceType: 'Bell Pepper', category: 'Vegetable', freshness: 'Rotten', label: 'Rotten Bell Pepper', trainCount: 460, valCount: 98, testCount: 98, precision: 95.9, recall: 96.9, f1: 96.4, keyIndicators: 'Collapsed watery walls, dark anthracnose spots.' },
  { id: 'fresh_cucumber', index: 12, produceType: 'Cucumber', category: 'Vegetable', freshness: 'Fresh', label: 'Fresh Cucumber', trainCount: 440, valCount: 95, testCount: 95, precision: 96.8, recall: 95.8, f1: 96.3, keyIndicators: 'Deep green turgid rind, minimal yellowing.' },
  { id: 'rotten_cucumber', index: 13, produceType: 'Cucumber', category: 'Vegetable', freshness: 'Rotten', label: 'Rotten Cucumber', trainCount: 430, valCount: 92, testCount: 92, precision: 95.7, recall: 96.7, f1: 96.2, keyIndicators: 'Yellowed shriveled ends, slimy dark lesions.' },
  { id: 'fresh_carrot', index: 14, produceType: 'Carrot', category: 'Vegetable', freshness: 'Fresh', label: 'Fresh Carrot', trainCount: 450, valCount: 96, testCount: 96, precision: 97.9, recall: 96.9, f1: 97.4, keyIndicators: 'Vivid orange taproot, smooth firm epidermis.' },
  { id: 'rotten_carrot', index: 15, produceType: 'Carrot', category: 'Vegetable', freshness: 'Rotten', label: 'Rotten Carrot', trainCount: 435, valCount: 93, testCount: 93, precision: 96.8, recall: 97.8, f1: 97.3, keyIndicators: 'Rubbery bending, white crown rot, black ring spots.' },
  { id: 'fresh_strawberry', index: 16, produceType: 'Strawberry', category: 'Fruit', freshness: 'Fresh', label: 'Fresh Strawberry', trainCount: 515, valCount: 110, testCount: 110, precision: 97.2, recall: 96.4, f1: 96.8, keyIndicators: 'Bright red achenes, lifted crisp green cap.' },
  { id: 'rotten_strawberry', index: 17, produceType: 'Strawberry', category: 'Fruit', freshness: 'Rotten', label: 'Rotten Strawberry', trainCount: 505, valCount: 108, testCount: 108, precision: 96.3, recall: 97.2, f1: 96.7, keyIndicators: 'Gray botrytis fuzz, slumped bruised base.' },
  { id: 'fresh_grape', index: 18, produceType: 'Grape', category: 'Fruit', freshness: 'Fresh', label: 'Fresh Grape', trainCount: 485, valCount: 104, testCount: 104, precision: 96.2, recall: 97.1, f1: 96.6, keyIndicators: 'Plump berries with natural bloom, pliable rachis.' },
  { id: 'rotten_grape', index: 19, produceType: 'Grape', category: 'Fruit', freshness: 'Rotten', label: 'Rotten Grape', trainCount: 475, valCount: 102, testCount: 102, precision: 97.0, recall: 96.1, f1: 96.5, keyIndicators: 'Shriveled raisining, split juice leaks, gray mold.' },
];

export const EFFICIENTNET_B0_STAGES: ArchitectureStage[] = [
  {
    id: 'input_rescaling',
    name: 'Input & Augmentation',
    stageGroup: 'Backbone',
    outputShape: '(None, 224, 224, 3)',
    totalParams: 0,
    stage1Trainable: false,
    stage2Trainable: false,
    operation: 'Resize 224×224 · RandomFlip · RandomRotation · Contrast',
    purpose: 'Standardizes variable phone/camera inputs and simulates lighting and orientation shifts encountered in retail inspection lines.',
  },
  {
    id: 'stem_conv',
    name: 'Stem Conv2D + BN + Swish',
    stageGroup: 'Backbone',
    outputShape: '(None, 112, 112, 32)',
    totalParams: 928,
    stage1Trainable: false,
    stage2Trainable: false,
    operation: 'Conv2D(32, 3×3, stride=2) → BatchNorm → SiLU',
    purpose: 'Captures low-level edge, color gradient, and peel gloss boundaries while halving spatial resolution.',
  },
  {
    id: 'mbconv_1_3',
    name: 'Blocks 1–3 (MBConv1 / MBConv6)',
    stageGroup: 'Backbone',
    outputShape: '(None, 28, 28, 40)',
    totalParams: 112456,
    stage1Trainable: false,
    stage2Trainable: false,
    operation: 'Depthwise separable inverted residuals + Squeeze-Excitation',
    purpose: 'Extracts mid-level skin texture signatures (citrus pores, banana speckling, tomato sheen) using pretrained ImageNet filters.',
  },
  {
    id: 'mbconv_4_5',
    name: 'Blocks 4–5 (MBConv6 SE)',
    stageGroup: 'Backbone',
    outputShape: '(None, 14, 14, 112)',
    totalParams: 954880,
    stage1Trainable: false,
    stage2Trainable: false,
    operation: '5×5 Depthwise kernels + Channel Attention',
    purpose: 'Builds geometric produce silhouettes and contrasts healthy surface continuity against sunken bruised depressions.',
  },
  {
    id: 'mbconv_6_7',
    name: 'Blocks 6–7 + Top Conv (Unfrozen S2)',
    stageGroup: 'Backbone',
    outputShape: '(None, 7, 7, 1280)',
    totalParams: 2981307,
    stage1Trainable: false,
    stage2Trainable: true,
    operation: 'Top 30 layers fine-tuned (BN kept frozen) · Grad-CAM Target: top_conv',
    purpose: 'Primary semantic feature tensor tapped by Grad-CAM to localize mold colonies, necrosis patches, and fungal lesions.',
  },
  {
    id: 'gap',
    name: 'Global Average Pooling 2D',
    stageGroup: 'Head',
    outputShape: '(None, 1280)',
    totalParams: 0,
    stage1Trainable: false,
    stage2Trainable: false,
    operation: 'Spatial mean over 7×7 feature maps',
    purpose: 'Collapses spatial maps into a compact 1,280-D descriptor vector, eliminating millions of dense flattening parameters.',
  },
  {
    id: 'head_dense',
    name: 'BatchNorm + Dropout + Dense(256)',
    stageGroup: 'Head',
    outputShape: '(None, 256)',
    totalParams: 333056,
    stage1Trainable: true,
    stage2Trainable: true,
    operation: 'BN → Dropout(0.4) → Dense(256, SiLU) → Dropout(0.3)',
    purpose: 'Adapts ImageNet semantic descriptors specifically to fresh vs. decaying agricultural texture manifolds.',
  },
  {
    id: 'output_softmax',
    name: 'Output Dense(20, Softmax)',
    stageGroup: 'Head',
    outputShape: '(None, 20)',
    totalParams: 5140,
    stage1Trainable: true,
    stage2Trainable: true,
    operation: 'Categorical Cross-Entropy · Label Smoothing 0.05',
    purpose: 'Outputs calibrated probability distribution across all 20 produce type × freshness classes.',
  },
];

/**
 * Reference two-stage training trajectory (EfficientNet-B0 curriculum benchmark).
 * Stage 1: Epochs 1–12 (frozen backbone, lr = 1e-3)
 * Stage 2: Epochs 13–25 (top 30 layers unfrozen, lr = 3e-5 -> 5e-6 cosine)
 */
export const TRAINING_HISTORY: TrainingEpoch[] = [
  { epoch: 1, stage: 1, trainAcc: 0.612, valAcc: 0.742, trainLoss: 1.482, valLoss: 0.914, learningRate: 1.0e-3 },
  { epoch: 2, stage: 1, trainAcc: 0.784, valAcc: 0.831, trainLoss: 0.782, valLoss: 0.592, learningRate: 1.0e-3 },
  { epoch: 3, stage: 1, trainAcc: 0.841, valAcc: 0.868, trainLoss: 0.548, valLoss: 0.456, learningRate: 1.0e-3 },
  { epoch: 4, stage: 1, trainAcc: 0.873, valAcc: 0.892, trainLoss: 0.431, valLoss: 0.378, learningRate: 1.0e-3 },
  { epoch: 5, stage: 1, trainAcc: 0.891, valAcc: 0.906, trainLoss: 0.372, valLoss: 0.334, learningRate: 1.0e-3 },
  { epoch: 6, stage: 1, trainAcc: 0.904, valAcc: 0.915, trainLoss: 0.331, valLoss: 0.308, learningRate: 5.0e-4 },
  { epoch: 7, stage: 1, trainAcc: 0.914, valAcc: 0.922, trainLoss: 0.296, valLoss: 0.289, learningRate: 5.0e-4 },
  { epoch: 8, stage: 1, trainAcc: 0.921, valAcc: 0.927, trainLoss: 0.278, valLoss: 0.276, learningRate: 5.0e-4 },
  { epoch: 9, stage: 1, trainAcc: 0.926, valAcc: 0.931, trainLoss: 0.262, valLoss: 0.265, learningRate: 2.5e-4 },
  { epoch: 10, stage: 1, trainAcc: 0.930, valAcc: 0.934, trainLoss: 0.251, valLoss: 0.258, learningRate: 2.5e-4 },
  { epoch: 11, stage: 1, trainAcc: 0.933, valAcc: 0.936, trainLoss: 0.242, valLoss: 0.254, learningRate: 2.5e-4 },
  { epoch: 12, stage: 1, trainAcc: 0.935, valAcc: 0.937, trainLoss: 0.236, valLoss: 0.251, learningRate: 1.2e-4 },
  { epoch: 13, stage: 2, trainAcc: 0.938, valAcc: 0.941, trainLoss: 0.228, valLoss: 0.232, learningRate: 3.0e-5 },
  { epoch: 14, stage: 2, trainAcc: 0.946, valAcc: 0.949, trainLoss: 0.196, valLoss: 0.204, learningRate: 2.8e-5 },
  { epoch: 15, stage: 2, trainAcc: 0.953, valAcc: 0.954, trainLoss: 0.172, valLoss: 0.186, learningRate: 2.5e-5 },
  { epoch: 16, stage: 2, trainAcc: 0.959, valAcc: 0.958, trainLoss: 0.154, valLoss: 0.173, learningRate: 2.1e-5 },
  { epoch: 17, stage: 2, trainAcc: 0.964, valAcc: 0.961, trainLoss: 0.139, valLoss: 0.163, learningRate: 1.8e-5 },
  { epoch: 18, stage: 2, trainAcc: 0.968, valAcc: 0.964, trainLoss: 0.128, valLoss: 0.155, learningRate: 1.5e-5 },
  { epoch: 19, stage: 2, trainAcc: 0.971, valAcc: 0.966, trainLoss: 0.119, valLoss: 0.149, learningRate: 1.2e-5 },
  { epoch: 20, stage: 2, trainAcc: 0.974, valAcc: 0.968, trainLoss: 0.112, valLoss: 0.145, learningRate: 1.0e-5 },
  { epoch: 21, stage: 2, trainAcc: 0.976, valAcc: 0.969, trainLoss: 0.106, valLoss: 0.142, learningRate: 8.0e-6 },
  { epoch: 22, stage: 2, trainAcc: 0.978, valAcc: 0.970, trainLoss: 0.101, valLoss: 0.140, learningRate: 6.5e-6 },
  { epoch: 23, stage: 2, trainAcc: 0.979, valAcc: 0.970, trainLoss: 0.097, valLoss: 0.139, learningRate: 5.5e-6 },
  { epoch: 24, stage: 2, trainAcc: 0.980, valAcc: 0.971, trainLoss: 0.095, valLoss: 0.138, learningRate: 5.0e-6 },
  { epoch: 25, stage: 2, trainAcc: 0.981, valAcc: 0.971, trainLoss: 0.093, valLoss: 0.138, learningRate: 5.0e-6 },
];

/**
 * Reference 10×10 confusion matrix aggregated by produce family (unseen test set: N = 2,078).
 * Rows = True family, Columns = Predicted family.
 */
export const CONFUSION_MATRIX_FAMILIES = [
  'Apple',
  'Banana',
  'Orange',
  'Tomato',
  'Potato',
  'Bell Pepper',
  'Cucumber',
  'Carrot',
  'Strawberry',
  'Grape',
];

export const CONFUSION_MATRIX_COUNTS: number[][] = [
  [220, 0, 2, 3, 0, 0, 0, 0, 0, 0],
  [0, 232, 0, 0, 1, 0, 2, 0, 0, 0],
  [2, 0, 198, 4, 1, 0, 0, 0, 0, 0],
  [3, 0, 1, 208, 0, 2, 0, 0, 1, 0],
  [1, 0, 1, 0, 185, 0, 2, 4, 0, 1],
  [0, 0, 0, 3, 0, 191, 3, 0, 1, 0],
  [0, 1, 0, 0, 2, 2, 180, 1, 0, 1],
  [0, 0, 0, 0, 3, 0, 1, 184, 1, 0],
  [1, 0, 0, 2, 0, 1, 0, 0, 211, 3],
  [0, 0, 0, 1, 1, 0, 1, 0, 4, 199],
];

export const PYTHON_BLUEPRINTS: { id: string; title: string; filename: string; code: string }[] = [
  {
    id: 'pipeline',
    title: 'Preprocessing & Augmentation',
    filename: 'data_pipeline.py',
    code: `import tensorflow as tf

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
AUTOTUNE = tf.data.AUTOTUNE

train_ds = tf.keras.utils.image_dataset_from_directory(
    "dataset/train",
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    label_mode="categorical",
    shuffle=True,
    seed=42,
)

# EfficientNet-B0 expects inputs in [0, 255] with built-in rescaling
data_augmentation = tf.keras.Sequential([
    tf.keras.layers.RandomFlip("horizontal"),
    tf.keras.layers.RandomRotation(0.08),
    tf.keras.layers.RandomZoom(0.12),
    tf.keras.layers.RandomContrast(0.15),
    tf.keras.layers.RandomBrightness(0.12),
], name="produce_augmentation")

train_ds = (
    train_ds
    .map(lambda x, y: (data_augmentation(x, training=True), y), num_parallel_calls=AUTOTUNE)
    .prefetch(AUTOTUNE)
)`,
  },
  {
    id: 'training',
    title: 'Two-Stage EfficientNet-B0',
    filename: 'train_efficientnet.py',
    code: `import tensorflow as tf
from tensorflow.keras import layers, models

def build_freshvision_model(num_classes: int = 20):
    base = tf.keras.applications.EfficientNetB0(
        include_top=False,
        weights="imagenet",
        input_shape=(224, 224, 3),
    )
    base.trainable = False  # Stage 1: Freeze pretrained backbone

    inputs = layers.Input(shape=(224, 224, 3))
    x = base(inputs, training=False)
    x = layers.GlobalAveragePooling2D(name="gap")(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.4)(x)
    x = layers.Dense(256, activation="swish")(x)
    x = layers.Dropout(0.3)(x)
    outputs = layers.Dense(num_classes, activation="softmax", name="predictions")(x)
    return models.Model(inputs, outputs, name="freshvision_efficientnet_b0"), base

model, base_model = build_freshvision_model(20)

# Stage 1: Head warmup (Epochs 1–12)
model.compile(
    optimizer=tf.keras.optimizers.Adam(1e-3),
    loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.05),
    metrics=["accuracy"],
)
model.fit(train_ds, validation_data=val_ds, epochs=12)

# Stage 2: Fine-tune top 30 layers while keeping BatchNorm frozen
base_model.trainable = True
for layer in base_model.layers[:-30]:
    layer.trainable = False
for layer in base_model.layers:
    if isinstance(layer, layers.BatchNormalization):
        layer.trainable = False

model.compile(
    optimizer=tf.keras.optimizers.Adam(3e-5),
    loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.05),
    metrics=["accuracy"],
)
model.fit(train_ds, validation_data=val_ds, epochs=13)`,
  },
  {
    id: 'gradcam',
    title: 'Grad-CAM Explanation',
    filename: 'gradcam.py',
    code: `import numpy as np
import tensorflow as tf

def make_gradcam_heatmap(img_array, model, last_conv_layer_name="top_conv", pred_index=None):
    grad_model = tf.keras.models.Model(
        inputs=model.inputs,
        outputs=[model.get_layer(last_conv_layer_name).output, model.output],
    )

    with tf.GradientTape() as tape:
        conv_outputs, predictions = grad_model(img_array)
        if pred_index is None:
            pred_index = tf.argmax(predictions[0])
        class_channel = predictions[:, pred_index]

    grads = tape.gradient(class_channel, conv_outputs)
    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
    conv_outputs = conv_outputs[0]

    heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
    heatmap = tf.squeeze(heatmap)
    heatmap = tf.maximum(heatmap, 0) / (tf.math.reduce_max(heatmap) + 1e-8)
    return heatmap.numpy().astype(np.float32)`,
  },
];

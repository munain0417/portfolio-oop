---
show: true
width: 6
group: Research
date: 2026-11-03  # used only for ordering (newest first)

title: Concept-Level Error Analysis of an I-JEPA Predictor
status: In progress
private: true
role: Solo project
question: What does a frozen I-JEPA predictor get wrong, and does it know where it will be wrong?
summary: Encodes the predictions of a frozen I-JEPA ViT-H/14 predictor and their targets with one shared TopK sparse autoencoder, and reads the difference between the two codes as a concept-level breakdown of the prediction error.
highlights:
  - "52% of the error is one direction: predictions shrink toward the mean. Beyond it, 8 SAE concepts explain 17.9% more, 1.37× the strongest baseline."
  - "The predictor misses local structure such as edges and gaps, and over-predicts object parts, background and texture (frequency-stratified permutation p ≤ 0.003)."
  - "The prediction norm alone ranks per-patch error (Spearman 0.663) and no trained head beat it, but it cannot say which concepts were missed."
tags: [Self-Supervised Learning, Interpretability, Sparse Autoencoders, PyTorch]
# Figure: files live in assets/images/projects/ (name must not start with "_"; about 1000px wide, 16:9 or 3:2, under ~150KB).
image: /assets/images/projects/jepa-error-concepts.png
image_alt: "Pipeline: a frozen I-JEPA ViT-H/14 produces a prediction and a target latent for each masked patch. Both pass through one shared TopK sparse autoencoder (16,384 concepts, 32 active), and the difference of the two codes gives the concept-level error. A separate head estimates the error from the prediction alone and is compared with the prediction norm."
---
{% include widgets/project_card.html p=page %}

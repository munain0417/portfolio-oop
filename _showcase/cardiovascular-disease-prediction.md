---
show: true
width: 6
group: Projects
date: 2026-11-02  # used only for ordering (newest first)

title: "HUFSCARE: Multimodal Cardiovascular Risk Prediction"  # quoted because of the colon
private: true
role: Solo project
# role: "Solo project · Advised by Prof. FULL NAME"  # use this once the professor has agreed
question: Do brain MRI and genotypes add value beyond clinical data?
summary: Combines clinical, brain MRI and SNP data from a synthetic KoGES-based educational dataset to predict hypertension and dyslipidemia, and measures each modality's contribution. Built for the KNIH-KSBi Healthcare AI Challenge 2026.
highlights:
  - "Hypertension-or-dyslipidemia AUROC: 0.75 with clinical data alone, 0.85 with all three."
  - "SNPs alone drive dyslipidemia prediction; hypertension draws on all three."
  - Traced a missing-MRI failure to age information shared across modalities.
tags: [Multimodal Fusion, Genomics, Healthcare AI]
# Figure: files live in assets/images/projects/ (name must not start with "_"; about 1000px wide, 16:9 or 3:2, under ~150KB).
image: /assets/images/projects/hufscare.png
image_alt: "Pipeline: clinical, SNP and brain MRI inputs each pass through an autoencoder and are fused by concatenation and logistic regression. AUROC rises from 0.75 with clinical data only to 0.85 with all three; removing SNPs lowers it the most (by 0.051), then MRI (0.032) and clinical data (0.027)."
---
{% include widgets/project_card.html p=page %}

# Portfolio Website Section — Animated Vector Illustrations Specification

## 1. Objective
Build an interactive website section showcasing 11 AI, Machine Learning, and Computer Vision projects. Each project card must pair:
1. A custom **animated graphic vector illustration (inline SVG)** inspired by the visual composition and color palette of its corresponding reference image (`1`–`11`).
2. Its structured **title, context/organization, and concise description**.

## 2. Visual System & Technical Direction
* **Color Palette (derived from reference artwork):**
  * Primary Deep Magenta / Burgundy: `#7B0848`
  * Accent Luminous Gold / Amber: `#F5B731`
  * Secondary Neon Magenta / Violet: `#D926A9`
  * Dark Plum / Deep Navy Canvas: `#1A0B1E`
  * Light Neutral Surface (for clean UI cards): `#F8F5F8`
* **Illustration Style:** Stylized, cohesive modern vector illustrations (not photorealistic). Maintain unified stroke weights, subtle glowing accents, and clean geometric shapes across all 11 SVGs so they feel like one unified collection.
* **Tech Stack:** Pure semantic HTML, CSS, inline SVGs, and vanilla JavaScript (zero external animation frameworks required).
* **Animation Behavior:**
  * Subtle, continuous ambient loops (`@keyframes` / SVG stroke-dasharray / CSS transforms) that stay lightweight and GPU-friendly.
  * Enhanced interactive state on hover/focus (e.g., scan lines activate, waveforms pulse faster, or paths illuminate).
  * Respect `prefers-reduced-motion: reduce`.

---

## 3. Project Catalog (Mapped to Reference Images 1–11)

### Project 1 — Recurrent Mutation Prediction in SARS-CoV-2
* **Reference Image:** `#1` (`images/01.png`)
* **Context:** PhD Research
* **Description:** Used machine learning and AI to predict recurrent mutations in SARS-CoV-2 (the virus behind COVID-19)—specifically mutations that arise independently and in parallel across lineages, reappearing again and again.
* **Vector Illustration Elements:** A glowing golden DNA/RNA double helix diagonally crossing a deep magenta backdrop surrounded by stylized viral particles.
* **Animation Direction:** Gentle vertical rotation/wave motion along the helix rungs while specific "mutation" base-pair nodes pulse in bright gold in a recurring sequence.

### Project 2 — Portable Anemia Detection via Conjunctiva Imaging
* **Reference Image:** `#2` (`images/02.png`)
* **Context:** Research Assistant — Universidad Peruana Cayetano Heredia (Peru)
* **Description:** Built a portable AI and computer vision system that diagnoses anemia from a smartphone photo of the lower inner eyelid (the conjunctiva). The pipeline automatically locates the conjunctiva, segments the target area, and predicts anemia.
* **Vector Illustration Elements:** Stylized close-up eye with the lower eyelid gently revealed, paired with a yellow-and-magenta smartphone framing the eye on its screen.
* **Animation Direction:** A glowing gold segmentation contour traces around the lower eyelid inside the phone viewport, followed by a subtle vertical computer-vision scan line and a diagnostic confirmation pulse.

### Project 3 — Microscope Saliva Analysis for Pregnancy Detection
* **Reference Image:** `#3` (`images/03.png`)
* **Context:** Built for a Researcher in Canada | Deployed on Google Cloud
* **Description:** Developed a computer vision classification model to detect pregnancy from microscopic images of saliva, identifying the distinct crystallization patterns present in pregnant women versus non-pregnant women, and deployed the full solution on Google Cloud.
* **Vector Illustration Elements:** Intricate golden fern-like crystal branching structures spread across a rich deep-magenta microscopic field.
* **Animation Direction:** Delicate `stroke-dashoffset` crystalline growth radiating outward from the center like frost forming under a microscope, with soft golden shimmer along the crystal tips.

### Project 4 — Urine-Based Breast Cancer Prediction (Time-Series Gas Sensors)
* **Reference Image:** `#4` (`images/04.png`)
* **Context:** Blue Box
* **Description:** Improved the predictive performance of a breast cancer detection system that warms urine samples and captures emitted gases via electronic sensors. Applied time-series analysis, feature engineering, and an evolutionary algorithm to overcome data sparsity and outperform the previous model.
* **Vector Illustration Elements:** Compact silver warming chamber holding a golden urine sample jar beside a laptop displaying multi-line gas sensor waveforms and biological analysis panels.
* **Animation Direction:** Subtle rising vapor particles inside the warming chamber synced with live, scrolling multi-channel sensor waveforms moving across the laptop screen.

### Project 5 — Coffee Leaf Stomata Detection for Drought Resistance
* **Reference Image:** `#5` (`images/05.png`)
* **Context:** Agricultural Computer Vision
* **Description:** Created a computer vision system that detects and counts microscopic stomata (pores) on coffee plant leaves. Measuring their distribution and degree of openness helps evaluate how resistant different coffee varieties are to drought and water scarcity.
* **Vector Illustration Elements:** Stylized organic cellular mosaic of a green coffee leaf epidermis dotted with oval stomata pores.
* **Animation Direction:** Individual stomata pores slowly breathe (opening and closing slightly) while crisp golden AI detection brackets/bounding rings lock onto and tally each pore.

### Project 6 — Corporate Growth Forecasting with Banking Data
* **Reference Image:** `#6` (`images/06.png`)
* **Context:** BBVA Data Challenge (Spain) — 3rd Place
* **Description:** Built a predictive machine learning model using banking data to forecast which companies will experience growth in the upcoming year, achieving 3rd place in BBVA's data competition in Spain.
* **Vector Illustration Elements:** A stylized stack of financial documents on a desk with a sculptural magenta-to-gold ribbon arrow curving sharply upward.
* **Animation Direction:** The upward arrow draws smoothly out of the document stack with a glowing golden sheen traveling toward the arrowhead, accompanied by subtle floating upward data sparks.

### Project 7 — Single-Channel Infrared Baby Heartbeat Monitor
* **Reference Image:** `#7` (`images/07.png`)
* **Context:** AI Computer Vision Health Monitoring
* **Description:** Designed a non-contact baby monitoring system that estimates an infant's heartbeat from infrared video using AI computer vision. Unlike prior approaches requiring three channels, this model achieves accurate heartbeat prediction using only a single infrared channel.
* **Vector Illustration Elements:** Sleek smart baby monitor camera in the foreground with a warm amber infrared silhouette of a sleeping baby behind a glowing white ECG heartbeat waveform.
* **Animation Direction:** A smooth, continuous ECG pulse travels left-to-right across the frame in sync with a subtle blinking status LED on the monitor camera lens.

### Project 8 — Conversational AI Agents for Local Businesses
* **Reference Image:** `#8` (`images/08.png`)
* **Context:** Small Businesses in Spain (e.g., Roasted Chicken Restaurant)
* **Description:** Developed automated conversational chat agents for small businesses in Spain to handle customer support inquiries and take incoming orders—including real-world deployment for a local roasted chicken restaurant.
* **Vector Illustration Elements:** Friendly floating magenta chatbot icon, a storefront/shop building with an AI gear emblem, and a prominent speech bubble containing dialogue lines.
* **Animation Direction:** The chatbot gently bobs in place while typing dots animate inside the speech bubble and small order-confirmation badges float upward from the storefront.

### Project 9 — Multimodal Deepfake Detection & Media Understanding
* **Reference Image:** `#9` (`images/09.png`)
* **Context:** Cybernet
* **Description:** Co-developed three AI systems to detect fake and manipulated images, videos, and audio, alongside multimodal media-understanding features including scene classification, object detection, and speaker diarization (separating individual voices in a dialogue).
* **Vector Illustration Elements:** Split-screen forensic dashboard comparing paired video frames, paired landmark photos, and dual golden audio waveforms linked by red verification connectors.
* **Animation Direction:** Audio waveforms oscillate dynamically at the bottom, a scanning bar sweeps across the video/image panels, and a red/gold verification pulse travels along the central connecting lines.

### Project 10 — Cost-and-Error Route Optimization for IP Telephony
* **Reference Image:** `#10` (`images/10.png`)
* **Context:** IP Telephony / VoIP Company
* **Description:** Engineered a multi-objective route optimization solution for an IP communications provider, balancing the trade-off between cheaper, error-prone routes and reliable, high-cost routes to select paths with both minimal cost and minimal errors.
* **Vector Illustration Elements:** Dense dark network of intertwined fiber paths illuminated by competing magenta routes and a single bright golden optimal path cutting cleanly across the frame.
* **Animation Direction:** Dim magenta pulses occasionally flicker/stall on suboptimal branches while bright golden light packets zip smoothly and continuously along the primary optimized route.

### Project 11 — Scientist Look-Alike Facial Recognition Web App
* **Reference Image:** `#11` (`images/11.png`)
* **Context:** Interactive Mobile Web Application
* **Description:** Built a mobile-friendly web application that captures a photo with the user's phone camera and uses facial recognition to match them with the historical scientist who looks most similar to them.
* **Vector Illustration Elements:** A person playfully sticking out their tongue while holding a smartphone displaying a split-screen facial comparison between their selfie and Albert Einstein's famous portrait.
* **Animation Direction:** A brief camera shutter flash on the phone screen followed by facial landmark mesh points lighting up across both portraits and a smooth match-percentage indicator locking in.
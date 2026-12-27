/* ─────────────────────────────────────────────────────────────
   Your projects. One block = one slide in the projector.
   To add a project: copy a block, change the text, and put a
   picture (about 1600 x 875) in the assets folder.

   title   name shown in big italics
   note    small line above the title, such as a status (or "")
   about   one or two sentences
   points  longer details, opened with the "Details" button ([] to hide)
   built   short list of tools ([] to hide)
   image   picture path, and alt: what the picture shows
   demo    live demo link ("" to hide)
   code    GitHub link ("" to hide)
   embed   true lets visitors run the demo inside the projector
           screen. Set it to false if the site refuses to load there.
   ───────────────────────────────────────────────────────────── */
const PROJECTS = [
  {
    title: "Delivery Route Optimizer",
    note: "Live app",
    about: "Plans a day of deliveries on real streets and re-plans when orders change. My C++ solver beat Google OR-Tools on 173 of 174 real Amazon routes.",
    points: [
      "Outperformed Google OR-Tools on 173 of 174 real Amazon routes (about 141 stops each), averaging 3.9% less estimated travel time with 0 late stops, at an equal 2-second, single-thread limit.",
      "Engineered a C++17 solver for the NP-hard vehicle routing problem with time windows and capacity limits, using Clarke–Wright savings, local search, and ruin-and-recreate, with O(1) time-window checks for moves between routes.",
      "Shipped a live full-stack app that plans deliveries on real streets (OpenStreetMap, Dijkstra/A*), accounts for time-of-day traffic, and re-plans when orders change mid-day. Deployed on Vercel, Render and Supabase.",
      "The demo runs on free hosting, so the first visit can take about a minute while the server wakes up."
    ],
    built: ["C++17", "Python", "FastAPI", "React", "PostgreSQL", "Docker"],
    image: "assets/route-optimizer.jpg",
    alt: "The route optimizer dashboard: four scooters' routes drawn on a map of Jaipur",
    demo: "https://route-optimization-ten-rho.vercel.app",
    code: "https://github.com/justanothercseguy/Route-Optimization",
    embed: true
  },
  {
    title: "Coupon Targeting",
    note: "Live app",
    about: "Finds the customers a coupon would actually persuade, not the ones who were going to buy anyway. Built on a real randomized ad experiment with 14 million users.",
    points: [
      "Wrote four uplift models from scratch on LightGBM (S-, T- and X-learners, and class transformation), along with the metrics that judge them, and cross-checked them against scikit-uplift and CausalML.",
      "In the 10% of users the X-learner picked, ads added 6.15 percentage points to the visit rate, against 5.13 for the usual approach of targeting likely buyers (Criteo data, average of 5 runs). For actual purchases, it did not beat the usual approach.",
      "Scored all 14 million users in about 200 seconds, and built a FastAPI service that answers for one customer in about 7 ms on a local machine.",
      "Shipped a live app where a shop uploads its customer list and budget, and gets back who to send a discount to, who to skip and why. Each shop can train its own model on a past campaign, and it refuses to train when the past coupons weren't given out at random.",
      "These are offline tests on public data, and the money figures in the app are estimates, with a simulated demo store.",
      "The demo asks you to make an account first. It runs on free hosting, so the first page can take about a minute while the server wakes up."
    ],
    built: ["Python", "LightGBM", "FastAPI", "React", "Docker"],
    image: "assets/coupon-targeting.jpg",
    alt: "The coupon targeting app checking a simulated customer: it says to send a discount, with an estimated 18.1 point uplift",
    demo: "https://coupon-targeting.vercel.app",
    code: "https://github.com/justanothercseguy/Coupon-Targeting",
    embed: true
  },
  {
    title: "DenseViTQ1Net",
    note: "Research project",
    about: "Spots plant diseases from leaf photos. One network reads fine detail, another sees the whole leaf, and each informs the other.",
    points: [
      "Engineered a hybrid CNN–Transformer architecture combining DenseNet121 multi-scale features with Vision Transformer representations, including multi-scale token fusion, crop-aware attention, and bidirectional cross-attention, for multiclass plant disease classification using PyTorch.",
      "Built PyTorch training and evaluation pipelines on PlantDoc data, and applied Grad-CAM, LIME, t-SNE, ROC curves, and confusion matrices for model explainability and evaluation."
    ],
    built: ["PyTorch", "DenseNet121", "Vision Transformer"],
    image: "assets/densevit.jpg",
    alt: "Diagram: a leaf photo goes through DenseNet121 and a Vision Transformer, joined by cross-attention to name the disease",
    demo: "",
    code: "",
    embed: false
  },
  {
    title: "Faces in low resolution",
    note: "Accepted at ICACCM 2026",
    about: "A segment-guided U-Net that helps recognise faces in blurry surveillance footage. I co-authored the paper.",
    points: [
      "Co-authored “Improving Identification Accuracy Using Segment Guided U-Net and Resolution Aware Images”, accepted at the 2026 International Conference on Advances in Computing, Communication and Materials (ICACCM), presenting a deep learning pipeline that uses a segment-guided U-Net architecture to improve face recognition accuracy in unconstrained, low-resolution surveillance imagery.",
      "Authors: Ravindra Soni, Arnav Agrawal, Adhya Jain and Harish Kumar Shakya.",
      "Contributed to evaluation on low-resolution benchmark datasets (SCface and QMUL-TinyFace), and supported qualitative analysis using Grad-CAM heatmaps, confirming the model consistently attends to discriminative facial regions under challenging imaging conditions."
    ],
    built: ["U-Net", "Computer vision", "Grad-CAM"],
    image: "assets/unet-faces.jpg",
    alt: "Diagram: a pixelated cartoon face passes through a U-Net guided by face segments and comes out clearer",
    demo: "",
    code: "",
    embed: false
  },
  {
    title: "AlignTrack",
    note: "Live app",
    about: "A personal tracker for clear aligner treatment: daily wear time, aligner changes, appointments and questions for the orthodontist, in one place. Installs on iPhone and Android.",
    points: [
      "Start and stop timer with a live progress ring, plus manual entries, compared with a daily wear target.",
      "Aligner schedule that keeps planned and actual change dates apart, and recalculates every later set when a date moves.",
      "Journal for symptoms and issues, with questions flagged for the next visit.",
      "Installs like an app, with reminders for change days and appointments. Open the live demo on your phone, then on iPhone tap Share and Add to Home Screen in Safari, or on Android tap Install app in the Chrome menu.",
      "The demo asks you to make an account first. Its server runs on free hosting, so the first sign-in can take about a minute while it wakes up."
    ],
    built: ["React", "TypeScript", "Node.js", "Express", "MongoDB"],
    image: "assets/aligntrack.jpg",
    alt: "The AlignTrack dashboard with sample data, on day 7 of a 10 day aligner set",
    demo: "https://align-track-ashy.vercel.app",
    code: "https://github.com/justanothercseguy/AlignTrack",
    embed: true
  }
];
